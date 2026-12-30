import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SeriesCatalog } from "@/components/freshflix/SeriesCatalog";

vi.mock("@/components/freshflix/LandscapeCard", () => ({ LandscapeCard: ({ m }: { m: { title: string } }) => <article>{m.title}</article> }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const all = Array.from({ length: 990 }, (_, i) => ({
  id: -i - 1, kind: "tv" as const, title: `Series ${i + 1}`, year: "2026", rating: 0,
  poster: null, backdrop: null, overview: "", lugandaVj: i === 989 ? "VJ Last" : "VJ Junior",
}));

describe("Bounded series browsing", () => {
  it("replaces each 30-item page instead of accumulating 990 cards", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<SeriesCatalog all={all} />);
    expect(screen.getAllByRole("article")).toHaveLength(30);
    expect(screen.getByRole("button", { name: "Previous series page" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next series page" }));
    expect(screen.getAllByRole("article")).toHaveLength(30);
    expect(screen.getAllByRole("article")[0]?.textContent).toBe("Series 31");
    fireEvent.click(screen.getByRole("button", { name: "Previous series page" }));
    expect(screen.getAllByRole("article")[0]?.textContent).toBe("Series 1");
  });
  it("filters the entire catalog and resets pagination, including VJs on the final page", () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<SeriesCatalog all={all} />);
    fireEvent.click(screen.getByRole("button", { name: "Next series page" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "VJ Last" } });
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("article").textContent).toBe("Series 990");
    expect(screen.getByRole("button", { name: "Next series page" })).toBeDisabled();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "missing title" } });
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    expect(screen.getAllByRole("article")[0]?.textContent).toBe("Series 1");
  });
});