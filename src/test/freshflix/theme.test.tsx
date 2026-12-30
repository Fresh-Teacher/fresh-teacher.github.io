import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "@/components/freshflix/ThemeProvider";

function Controls() {
  const { theme, toggleTheme } = useTheme();
  return <button onClick={toggleTheme} aria-label="Toggle theme"><output>{theme}</output></button>;
}

beforeEach(() => { localStorage.clear(); window.history.replaceState({}, '', '/freshflix'); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); window.history.replaceState({}, '', '/'); });

describe("Theme preferences", () => {
  it("defaults to dark even when the device prefers light", () => {
    render(<ThemeProvider><Controls /></ThemeProvider>);
    expect(screen.getByRole("status")).toHaveTextContent("dark");
  });

  it("applies a saved light choice without briefly writing dark", () => {
    localStorage.setItem("freshflix-theme", "light");
    document.documentElement.classList.remove("dark");
    const toggle = vi.spyOn(document.documentElement.classList, "toggle");
    render(<ThemeProvider><Controls /></ThemeProvider>);
    expect(screen.getByRole("status")).toHaveTextContent("light");
    expect(toggle).not.toHaveBeenCalledWith("dark", true);
  });

  it("uses a saved dark preference instead of the device's light preference", () => {
    localStorage.setItem("freshflix-theme", "dark");
    render(<ThemeProvider><Controls /></ThemeProvider>);
    expect(screen.getByRole("status")).toHaveTextContent("dark");
  });

  it("switches both ways and saves the choice for a later visit", () => {
    const first = render(<ThemeProvider><Controls /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button"));
    expect(localStorage.getItem("freshflix-theme")).toBe("light");
    fireEvent.click(screen.getByRole("button"));
    expect(localStorage.getItem("freshflix-theme")).toBe("dark");
    first.unmount();
    render(<ThemeProvider><Controls /></ThemeProvider>);
    expect(screen.getByRole("status")).toHaveTextContent("dark");
  });

  it("keeps a manual choice when the device theme changes", () => {
    let systemChange: (() => void) | undefined;
    const media = { matches: false, addEventListener: (_: string, fn: () => void) => { systemChange = fn; }, removeEventListener: vi.fn() };
    vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
    render(<ThemeProvider><Controls /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button"));
    act(() => systemChange?.());
    expect(screen.getByRole("status")).toHaveTextContent("light");
  });

  it("still toggles when preference storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    render(<ThemeProvider><Controls /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("status")).toHaveTextContent("light");
  });
});