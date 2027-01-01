import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/freshflix.search";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(), searchMedia: vi.fn(), searchLocalCatalog: vi.fn(), params: { q: "dolittle", type: "translated" },
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options, useSearch: () => mocks.params }),
  useNavigate: () => mocks.navigate,
}));
vi.mock("@/lib/freshflix/movie-api", () => ({ searchMedia: mocks.searchMedia, searchLocalCatalog: mocks.searchLocalCatalog }));
vi.mock("@/components/freshflix/MediaCard", () => ({ MediaCard: ({ m }: { m: { title: string } }) => <span>{m.title}</span> }));
vi.mock("@/components/freshflix/AdSenseBanner", () => ({ AdSenseBanner: () => null }));
// The Reelplexi shelf has its own tests; this page test covers the local and online catalog search only.
vi.mock("@/components/freshflix/ReelplexiMovies", () => ({ ReelplexiMovies: () => null }));

afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); mocks.params.q = "dolittle"; localStorage.clear(); });

function setup() {
  mocks.searchLocalCatalog.mockResolvedValue({ cards: [{ id: -1, kind: "movie", title: "Dr. Dolittle 2", year: "2001", poster: null, backdrop: null, rating: 0, overview: "", lugandaVj: "VJ Emmy" }], vjIntent: null });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Page = Route.options.component;
  if (!Page) throw new Error("Search page is missing");
  render(<QueryClientProvider client={client}><Page /></QueryClientProvider>);
}

describe("Fresh TV search page", () => {
  it("sends only the final remote query after 400ms of typing inactivity", async () => {
    vi.useFakeTimers();
    mocks.params.q = "";
    mocks.searchMedia.mockResolvedValue([]);
    setup();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "do" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "dolittle" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(399); });
    expect(mocks.searchMedia).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(mocks.searchMedia).toHaveBeenCalledTimes(1);
    expect(mocks.searchMedia).toHaveBeenCalledWith({ data: { q: "dolittle" } });
  });
  it("searches local titles immediately but never sends a one-character remote query", async () => {
    mocks.params.q = "d";
    setup();
    await waitFor(() => expect(mocks.searchLocalCatalog).toHaveBeenCalledWith({ data: { q: "d" } }));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 450)); });
    expect(mocks.searchMedia).not.toHaveBeenCalled();
  });
  it("preserves the translated filter while typing a new query", async () => {
    mocks.searchMedia.mockResolvedValue([]);
    setup();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "avengers" } });
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalled());
    const navigation = mocks.navigate.mock.calls[0]?.[0];
    expect(navigation.search({ q: "dolittle", type: "translated" })).toEqual({ q: "avengers", type: "translated" });
  });
  it("keeps local matches after a successful empty online reply", async () => {
    mocks.searchMedia.mockResolvedValue([]);
    setup();
    await waitFor(() => expect(mocks.searchMedia).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(screen.getAllByText("Dr. Dolittle 2").length).toBeGreaterThan(0);
  });
  it('remembers a successful local-only search without online matches', async () => {
    vi.useFakeTimers();
    mocks.searchMedia.mockResolvedValue([]);
    setup();
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(JSON.parse(localStorage.getItem('freshflix-recent-searches') ?? '[]')).toContain('dolittle');
  });
  it("retries failed online search while retaining local matches", async () => {
    mocks.searchMedia.mockRejectedValueOnce(new Error("Offline")).mockResolvedValue([]);
    setup();
    const retry = await screen.findByRole("button", { name: "Retry online search" });
    expect(screen.getAllByText("Dr. Dolittle 2").length).toBeGreaterThan(0);
    fireEvent.click(retry);
    await waitFor(() => expect(mocks.searchMedia).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});