import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useWatchlist } from "@/hooks/freshflix/use-watchlist";
import type { MediaCardData } from "@/lib/freshflix/tmdb.functions";

const movie: MediaCardData = {
  id: 10808,
  kind: "movie",
  title: "Dr. Dolittle 2",
  year: "2001",
  rating: 5.3,
  overview: "",
  poster: null,
  backdrop: null,
};

describe("Imported personal watchlist", () => {
  beforeEach(() => localStorage.clear());

  it("saves a movie, restores it after reopening, and removes it on a second toggle", () => {
    const first = renderHook(() => useWatchlist());
    act(() => first.result.current.toggle(movie));
    expect(first.result.current.has(movie)).toBe(true);
    expect(JSON.parse(localStorage.getItem("nexvid-watchlist") ?? "[]")).toEqual([movie]);
    first.unmount();

    const reopened = renderHook(() => useWatchlist());
    expect(reopened.result.current.items).toEqual([movie]);
    act(() => reopened.result.current.toggle(movie));
    expect(reopened.result.current.items).toEqual([]);
    expect(reopened.result.current.has(movie)).toBe(false);
  });
});