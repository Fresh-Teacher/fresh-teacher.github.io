import { afterEach, describe, expect, it, vi } from "vitest";
// Exercise retained archive metadata independently of the temporary outage switch.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: T[], imported: T[]) => [...archived, ...imported],
}));
vi.mock("@/data/freshflix/maasokulutimbe-movies.json", () => ({ default: { translated: [], original: [] } }));

vi.mock("@/data/freshflix/luganda-movies.json", () => ({ default: [{
  title: "A Social Contract", year: 2024, vj: "VJ Junior", href: "https://mobifliks.info/downloadmp4.php?file=social.mp4",
  thumbnail: "https://www.mobifliks.com/admin/thumbs/social.jpg", overview: "A Fourth of July dinner turns deadly.",
  director: "Jason Mac", genres: ["Thriller"], genreIds: [53], rating: 6.1, voteCount: 123,
  runtime: "1h 38m", poster: "/poster.jpg", backdrop: "/backdrop.jpg", tmdbId: 123456, trailerKey: "official-key",
  cast: [{ name: "Sean Astin", profile: "/sean.jpg" }, { name: "Domenica Cameron-Scorsese", profile: null }],
}] }));
vi.mock("@/data/freshflix/non-translated-movies.json", () => ({ default: [{
  title: "Localized Martial Arts", year: 1980, href: "https://mobifliks.info/downloadmp4.php?file=martial.mp4",
  thumbnail: "https://www.mobifliks.com/admin/thumbs/martial.jpg", overview: "A martial artist protects his village.",
  director: "Local Director", genres: ["Action"], genreIds: [28], cast: [{ name: "Local Star", profile: null }],
}] }));
vi.mock("@/data/freshflix/baked-images.json", () => ({ default: {
  "https://image.tmdb.org/t/p/w1280/baked-backdrop.jpg": "/local-media/movies/backdrop-fixture.webp",
  "https://www.mobifliks.com/admin/thumbs/baked.jpg": "/local-media/movies/thumbnail-fixture.webp",
} }));

import { findLugandaStreams, listNonTranslatedMovies, localMovieId } from "@/lib/freshflix/luganda-movies";
import { getDetail, getLocalDetail, getCategoryPage } from "@/lib/freshflix/movie-catalog";
import { metadataImage } from "@/lib/freshflix/catalog-metadata";
import { REMOTE_ASSET_BASE } from "@/lib/remote-assets";

afterEach(() => vi.unstubAllGlobals());

describe("Pre-baked catalog metadata", () => {
  it("reads synopsis, director, ratings, cast photos and artwork with zero upstream calls", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetcher);
    const entry = findLugandaStreams("A Social Contract", 2024)[0];
    if (!entry) throw new Error("Missing fixture");
    const id = localMovieId(entry);
    const d = await getDetail({ data: { kind: "movie", id } });
    expect(d.id).toBe(id);
    expect(d.overview).toBe("A Fourth of July dinner turns deadly.");
    expect(d.director).toBe("Jason Mac");
    expect(d.genres).toEqual(["Thriller"]);
    expect(d.rating).toBe(6.1);
    expect(d.voteCount).toBe(123);
    expect(d.runtime).toBe("1h 38m");
    expect(d.poster).toBe("https://image.tmdb.org/t/p/w500/poster.jpg");
    expect(d.backdrop).toBe("https://image.tmdb.org/t/p/w1280/backdrop.jpg");
    expect(d.cast).toEqual([
      { name: "Sean Astin", character: "", photo: "https://image.tmdb.org/t/p/w185/sean.jpg" },
      { name: "Domenica Cameron-Scorsese", character: "", photo: null },
    ]);
    expect(d.trailerKey).toBe("official-key");
    expect(await getLocalDetail({ data: { id } })).toEqual(d);
    const page = await getCategoryPage({ data: { slug: "luganda-translated", page: 1 } });
    expect(page?.items[0]?.backdrop).toBe(d.backdrop);
    expect(findLugandaStreams(d.title, d.year)[0]?.href).toBe(entry.href);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("keeps unmatched original-language movie metadata and artwork without TMDB", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const entry = listNonTranslatedMovies()[0];
    if (!entry) throw new Error("Missing original-language fixture");
    const d = await getDetail({ data: { kind: "movie", id: localMovieId(entry) } });
    expect(d.overview).toBe("A martial artist protects his village.");
    expect(d.genres).toEqual(["Action"]);
    expect(d.director).toBe("Local Director");
    expect(d.cast[0]?.name).toBe("Local Star");
    expect(d.poster).toBe("https://www.mobifliks.com/admin/thumbs/martial.jpg");
    expect(d.backdrop).toBeNull();
    expect(d.trailerKey).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("expands compact image paths but preserves existing absolute image links", () => {
    expect(metadataImage("/actor.jpg", "w185")).toBe("https://image.tmdb.org/t/p/w185/actor.jpg");
    expect(metadataImage("https://image.tmdb.org/t/p/w500/art.jpg", "w500")).toBe("https://image.tmdb.org/t/p/w500/art.jpg");
    expect(metadataImage("javascript:alert(1)", "w500")).toBeNull();
  });
  it("uses pre-baked backdrops and thumbnails instead of external image servers", () => {
    expect(metadataImage("/baked-backdrop.jpg", "w1280")).toBe(`${REMOTE_ASSET_BASE}/local-media/movies/backdrop-fixture.webp`);
    expect(metadataImage("https://www.mobifliks.com/admin/thumbs/baked.jpg", "w500")).toBe(`${REMOTE_ASSET_BASE}/local-media/movies/thumbnail-fixture.webp`);
    expect(metadataImage("/local-media/movies/backdrop-fixture.webp", "w1280")).toBe(`${REMOTE_ASSET_BASE}/local-media/movies/backdrop-fixture.webp`);
    expect(metadataImage("/local-media/../private.webp", "w500")).toBeNull();
  });
});