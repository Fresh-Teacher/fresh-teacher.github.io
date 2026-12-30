import { describe, expect, it } from "vitest";
import { getNavigationCategories } from "@/lib/freshflix/navigation";
import { GENRES, getCategoryBySlug } from "@/lib/freshflix/categories";
import { listVjs } from "@/lib/freshflix/luganda-movies";

describe("Quick access destinations", () => {
  it("includes the local non-translated movie collection", () => {
    const { nonTranslated } = getNavigationCategories();
    expect(nonTranslated.map((category) => category.slug)).toEqual(["non-translated-movies"]);
    expect(nonTranslated[0]?.source).toEqual({ type: "non-translated", genreId: null });
  });
  it("links every genre exclusively to translated movies", () => {
    const { genres } = getNavigationCategories();
    expect(genres.map((category) => category.source)).toEqual(GENRES.map(([, genreId]) => ({ type: "luganda-genre", genreId })));
    expect(genres.find((category) => category.slug === "translated-action-movies")?.source).toEqual({ type: "luganda-genre", genreId: 28 });
  });
  it("includes all named VJs with their own translated destinations", () => {
    const { vjs } = getNavigationCategories();
    expect(vjs.map((category) => category.title)).toEqual(listVjs().map((vj) => vj.name));
    for (const category of vjs) expect(getCategoryBySlug(category.slug)?.source).toEqual({ type: "vj", vj: category.title });
  });
  it("excludes untranslated extras and includes the full translated collection", () => {
    const { translated, vjs, genres } = getNavigationCategories();
    expect(translated.map((category) => category.slug)).toEqual(["luganda-translated"]);
    expect([...translated, ...vjs, ...genres].some((category) => category.source.type === "tmdb-list" || category.source.type === "tmdb-genre")).toBe(false);
  });
});