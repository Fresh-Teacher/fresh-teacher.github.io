import { act, renderHook } from "@testing-library/react";
import { describe, expect, it , vi } from "vitest";
// Retained archive behavior is tested independently of the live outage catalog.
// catalog-visibility/imported-catalog tests exercise the real imported-only mode.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: readonly T[], imported: readonly T[]) => [...archived, ...imported],
}));
vi.mock("@/data/freshflix/maasokulutimbe-movies.json", () => ({ default: { translated: [], original: [] } }));
vi.mock("@/data/freshflix/catalog-summary.json", async () => {
  const { buildCatalogSummary } = await import("@/lib/freshflix/luganda-movies");
  return { default: buildCatalogSummary() };
});

import catalog from "@/data/freshflix/luganda-movies.json";
import { movieImageSources } from "@/lib/freshflix/movie-images";
import { getLugandaThumbnail } from "@/lib/freshflix/luganda-movies";
import { useMovieImage } from "@/hooks/freshflix/use-movie-image";
import { metadataImage } from "@/lib/freshflix/catalog-metadata";
import { cloudflareImageUrl } from "@/lib/cloudflare-media";

const thumbnail = metadataImage("https://upload.wikimedia.org/wikipedia/en/f/f3/Pacific_Rim_FilmPoster.jpeg", "w500");
// The saved poster is tried from storage first, then at its original address.
const stored = thumbnail ? cloudflareImageUrl(thumbnail) : null;
const movie = {
  kind: "movie" as const,
  title: "Pacific Rim",
  year: "2013",
  poster: "https://image.tmdb.org/t/p/w342/poster.jpg",
  backdrop: "https://image.tmdb.org/t/p/w1280/backdrop.jpg",
  ...(thumbnail ? { thumbnail } : {}),
};

describe("Catalog thumbnails", () => {
  it("retains thumbnail fields as the local catalog grows", () => {
    expect(catalog.length).toBeGreaterThanOrEqual(1099);
    expect(catalog.every((entry) => Object.hasOwn(entry, "thumbnail"))).toBe(true);
  });
  it("matches Pacific Rim artwork by title and year", () => {
    expect(getLugandaThumbnail("Pacific Rim", "2013")).toBe(thumbnail);
    expect(getLugandaThumbnail("Pacific Rim", "2018")).toBeNull();
  });
  it("preserves the uploaded Lion King artwork", () => {
    expect(getLugandaThumbnail("The Lion King", "1994")).toBe(
      metadataImage("https://upload.wikimedia.org/wikipedia/en/3/3d/The_Lion_King_poster.jpg", "w500"),
    );
    expect(getLugandaThumbnail("The Lion King", "2019")).toBeNull();
  });
});

describe("TMDB-first thumbnail fallback", () => {
  it("tries TMDB before supplied thumbnails", () => {
    expect(movieImageSources(movie)).toEqual([movie.poster, stored, thumbnail]);
    expect(movieImageSources(movie, true)).toEqual([movie.backdrop, movie.poster, stored, thumbnail]);
  });
  it("uses the supplied thumbnail immediately when TMDB artwork is absent", () => {
    expect(movieImageSources({ ...movie, poster: null, backdrop: null })).toEqual([stored, thumbnail]);
  });
  it("does not use a movie thumbnail for a TV show with the same name", () => {
    const { thumbnail: _thumbnail, ...withoutThumbnail } = movie;
    expect(movieImageSources({ ...withoutThumbnail, kind: "tv", poster: null })).toEqual([]);
  });
  it("does not silently read the movie catalog when a thumbnail was not supplied", () => {
    const { thumbnail: _thumbnail, ...withoutThumbnail } = movie;
    expect(movieImageSources({ ...withoutThumbnail, poster: null, backdrop: null })).toEqual([]);
  });
  it("receives offline thumbnail fallbacks from real local detail data", async () => {
    const { findLugandaStreams, localMovieId } = await import("@/lib/freshflix/luganda-movies");
    const { getLocalDetail } = await import("@/lib/freshflix/movie-catalog");
    const entry = findLugandaStreams("Pacific Rim", "2013")[0];
    if (!entry) throw new Error("Pacific Rim missing from catalog");
    const detail = await getLocalDetail({ data: { id: localMovieId(entry) } });
    expect(detail.thumbnail).toBe(thumbnail);
    expect(movieImageSources({ ...detail, poster: null, backdrop: null })).toEqual([stored, thumbnail]);
  });
  it("advances on failures and stops after every source fails", () => {
    const { result } = renderHook(() => useMovieImage(movie, true));
    expect(result.current.src).toBe(movie.backdrop);
    act(() => result.current.onError());
    expect(result.current.src).toBe(movie.poster);
    act(() => result.current.onError());
    expect(result.current.src).toBe(stored);
    act(() => result.current.onError());
    expect(result.current.src).toBe(thumbnail);
    act(() => result.current.onLoad());
    expect(result.current.loaded).toBe(true);
    act(() => result.current.onError());
    expect(result.current.src).toBeNull();
    expect(result.current.loaded).toBe(false);
  });
  it("resets failed sources when the selected movie changes", () => {
    const { result, rerender } = renderHook(({ data }) => useMovieImage(data), { initialProps: { data: movie } });
    for (let failure = 0; failure < 4; failure += 1) act(() => result.current.onError());
    expect(result.current.src).toBeNull();
    rerender({ data: { ...movie, title: "Another film", poster: "https://image.tmdb.org/t/p/w342/new.jpg" } });
    expect(result.current.src).toBe("https://image.tmdb.org/t/p/w342/new.jpg");
    expect(result.current.loaded).toBe(false);
  });
});