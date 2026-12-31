import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FeaturedMovies } from "@/components/freshflix/FeaturedMovies";

vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/hooks/freshflix/use-movie-image", () => ({ useMovieImage: () => ({ src: null }) }));
const movies = ["First movie", "Second movie"].map((title, i) => ({ id: -i - 1, kind: "movie" as const, title, year: "2026", rating: 7, poster: null, backdrop: null, overview: "Movie overview", lugandaVj: "VJ Junior" }));
function motion(reduced: boolean) {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
}
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
describe("Featured movie controls", () => {
  it("swipes in both directions, stops autoplay and ignores vertical gestures", () => {
    vi.useFakeTimers(); motion(false);
    class Pointer extends MouseEvent {
      pointerId = 1;
      isPrimary = true;
    }
    vi.stubGlobal("PointerEvent", Pointer);
    render(<FeaturedMovies movies={movies} />);
    const carousel = screen.getByRole("region", { name: "Featured movies" });
    fireEvent.pointerDown(carousel, { clientX: 250, clientY: 200 });
    fireEvent.pointerUp(carousel, { clientX: 100, clientY: 205 });
    expect(screen.getByRole("heading", { name: "Second movie" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole("heading", { name: "Second movie" })).toBeInTheDocument();
    fireEvent.pointerDown(carousel, { clientX: 100, clientY: 200 });
    fireEvent.pointerUp(carousel, { clientX: 250, clientY: 205 });
    expect(screen.getByRole("heading", { name: "First movie" })).toBeInTheDocument();
    fireEvent.pointerDown(carousel, { clientX: 100, clientY: 200 });
    fireEvent.pointerUp(carousel, { clientX: 160, clientY: 350 });
    expect(screen.getByRole("heading", { name: "First movie" })).toBeInTheDocument();
  });
  it("does not automatically advance for reduced-motion visitors", () => {
    vi.useFakeTimers(); motion(true);
    render(<FeaturedMovies movies={movies} />);
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole("heading", { name: "First movie" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play featured movies" })).toBeInTheDocument();
  });
  it("advances normally, then stops after manual navigation", () => {
    vi.useFakeTimers(); motion(false);
    render(<FeaturedMovies movies={movies} />);
    act(() => vi.advanceTimersByTime(7000));
    expect(screen.getByRole("heading", { name: "Second movie" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next featured movie" }));
    expect(screen.getByRole("heading", { name: "First movie" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole("heading", { name: "First movie" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous featured movie" }));
    expect(screen.getByRole("heading", { name: "Second movie" })).toBeInTheDocument();
  });
  it("pauses explicitly and permits selecting a movie", () => {
    vi.useFakeTimers(); motion(false);
    render(<FeaturedMovies movies={movies} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause featured movies" }));
    act(() => vi.advanceTimersByTime(14000));
    expect(screen.getByRole("heading", { name: "First movie" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show Second movie" }));
    expect(screen.getByRole("heading", { name: "Second movie" })).toBeInTheDocument();
  });
});
