import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SCROLL_TOP_THRESHOLD, ScrollToTop } from "@/components/freshflix/ScrollToTop";

function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: y });
  fireEvent.scroll(window);
}

describe("Scroll back to top button", () => {
  it("appears only past the scroll threshold and returns to the top when clicked", () => {
    const scrollToSpy = vi.fn();
    Object.defineProperty(window, "scrollTo", { configurable: true, writable: true, value: scrollToSpy });
    scrollTo(0);

    const { container } = render(<ScrollToTop />);
    const button = container.querySelector("button");
    if (!button) throw new Error("Scroll control is missing");
    expect(screen.queryByRole("button", { name: "Scroll back to top" })).toBeNull();

    scrollTo(SCROLL_TOP_THRESHOLD);
    expect(screen.queryByRole("button", { name: "Scroll back to top" })).toBeNull();

    scrollTo(SCROLL_TOP_THRESHOLD + 1);
    expect(screen.getByRole("button", { name: "Scroll back to top" })).toBe(button);

    fireEvent.click(button);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    scrollTo(0);
    expect(screen.queryByRole("button", { name: "Scroll back to top" })).toBeNull();
  });
});
