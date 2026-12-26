import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuickSearch } from "@/components/freshflix/QuickSearch";

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), onSearchPage: false }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mocks.navigate,
  useRouterState: () => mocks.onSearchPage,
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); mocks.onSearchPage = false; });

const destination = { to: "/freshflix/search", search: { q: "" } };
describe("Fresh TV header search", () => {
  it("opens the dedicated page from the header", () => {
    render(<QuickSearch />);
    fireEvent.click(screen.getByRole("button", { name: "Search Fresh TV" }));
    expect(mocks.navigate).toHaveBeenCalledWith(destination);
  });
  it.each([{ key: "k", ctrlKey: true }, { key: "k", metaKey: true }, { key: "/" }])("routes shortcut %j to search", (shortcut) => {
    render(<QuickSearch />);
    fireEvent.keyDown(document, shortcut);
    expect(mocks.navigate).toHaveBeenCalledWith(destination);
  });
  it("does not intercept a slash typed into an input", () => {
    render(<><QuickSearch /><input aria-label="Other input" /></>);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "/" });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("focuses the current search without resetting its query or filter", () => {
    mocks.onSearchPage = true;
    render(<><QuickSearch /><input aria-label="Search Fresh TV movies, series, live TV and VJs" defaultValue="avengers" /></>);
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
