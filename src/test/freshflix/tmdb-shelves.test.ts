import { describe, expect, it } from "vitest";
import { matchTmdbToLocal, trailerOnly, type MediaCardData } from "@/lib/freshflix/movie-catalog";
import { cardBadge, findLugandaStreams } from "@/lib/freshflix/luganda-movies";

const tmdbCard = (title: string, year: string, popularity: number): MediaCardData => ({
  id: popularity, kind: "movie", title, year, poster: "/p.jpg", backdrop: "/b.jpg", rating: 7, overview: "x", popularity,
});

describe("TMDB home shelves", () => {
  it("keeps TMDB order, drops untranslated titles and uses local playable IDs", () => {
    const list = [tmdbCard("Evil Dead Rise", "2023", 90), tmdbCard("Not A Real Movie Zzz", "2023", 80), tmdbCard("Dr. Dolittle 2", "2001", 70)];
    const out = matchTmdbToLocal(list, findLugandaStreams, 12);
    expect(out.map((m) => m.title)).toEqual(["Evil Dead Rise", "Dr. Dolittle 2"]);
    expect(out.every((m) => m.id < 0 && m.backdrop === "/b.jpg")).toBe(true);
  });
});

describe("Trailer shelves", () => {
  it("drops titles that have a translated release so trailers stay separate from movies", () => {
    const list = [tmdbCard("Evil Dead Rise", "2023", 90), tmdbCard("Not A Real Movie Zzz", "2023", 80)];
    expect(trailerOnly(list, findLugandaStreams, 12).map((m) => m.title)).toEqual(["Not A Real Movie Zzz"]);
  });

  it("labels translated, non-translated and trailer cards", () => {
    const [translated] = matchTmdbToLocal([tmdbCard("Evil Dead Rise", "2023", 90)], findLugandaStreams, 1);
    expect(cardBadge(translated!)).toBe("translated");
    expect(cardBadge(tmdbCard("Not A Real Movie Zzz", "2023", 80))).toBe("trailer");
    expect(cardBadge({ ...tmdbCard("Not A Real Movie Zzz", "2023", 80), id: -5 })).toBe("non-translated");
  });
});
