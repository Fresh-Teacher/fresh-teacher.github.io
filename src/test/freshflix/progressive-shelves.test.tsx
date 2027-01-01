import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProgressiveShelves } from "@/components/freshflix/ProgressiveShelves";

const mocks = vi.hoisted(() => ({ getMore: vi.fn() }));
vi.mock("@/lib/freshflix/home-query", () => ({ homeMoreQuery: { queryKey: ["home-more"], queryFn: mocks.getMore } }));
vi.mock("@/components/freshflix/LandscapeCard", () => ({ LandscapeRow: ({ title }: { title: string }) => <h2>{title}</h2> }));
vi.mock("@/components/freshflix/HomeInfiniteGrid", () => ({ ExploreMoreGrid: ({ displayed }: { displayed: { id: number }[] }) => <section aria-label="Explore grid" data-ids={displayed.map(item => item.id).join(',')} /> }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("Progressive homepage data", () => {
  it('opens discovery after the shelves finish and excludes movies already on the homepage', async () => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
    const item = { id: -1, kind: 'movie' as const, title: 'Film', year: '2026', poster: null, backdrop: null, overview: '', rating: 0 };
    const hero = { ...item, id: -2 };
    mocks.getMore.mockResolvedValue({ rows: [] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><ProgressiveShelves initialRows={[{ title: 'Luganda Translated', items: [item] }]} heroes={[hero]} explore /></QueryClientProvider>);
    expect(screen.queryByRole('region', { name: 'Explore grid' })).not.toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'More movies' }).click());
    await waitFor(() => expect(screen.getByRole('region', { name: 'Explore grid' })).toHaveAttribute('data-ids', '-2,-1'));
  });
  it("keeps append loading visible until the movie request finishes", async () => {
    let intersect: IntersectionObserverCallback | undefined;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { intersect = callback; }
      observe() {}
      disconnect() {}
    });
    let finish: ((value: { rows: [] }) => void) | undefined;
    mocks.getMore.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><ProgressiveShelves initialRows={[]} heroes={[]} /></QueryClientProvider>);
    act(() => {
      if (!intersect) throw new Error("Missing scroll observer");
      intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Loading more movies…"));
    await act(async () => { finish?.({ rows: [] }); });
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  });
  it("defers the extra request until scrolling through initial rows, then reveals two shelves at a time", async () => {
    let intersect: IntersectionObserverCallback | undefined;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { intersect = callback; }
      observe() {}
      disconnect() {}
    });
    const item = { id: -1, kind: "movie" as const, title: "Film", year: "2026", poster: null, backdrop: null, overview: "", rating: 0 };
    mocks.getMore.mockResolvedValue({ rows: [{ title: "Extra", items: [item] }] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><ProgressiveShelves initialRows={["One", "Two", "Three"].map(title => ({ title, items: [item] }))} heroes={[]} /></QueryClientProvider>);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(mocks.getMore).not.toHaveBeenCalled();
    const scroll = () => act(() => {
      if (!intersect) throw new Error("Missing scroll observer");
      intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    scroll();
    expect(screen.getAllByRole("heading")).toHaveLength(3);
    expect(mocks.getMore).not.toHaveBeenCalled();
    scroll();
    await waitFor(() => expect(mocks.getMore).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    scroll();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Extra" })).toBeInTheDocument());
  });
});