import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

/** Page offset (px) after which the button appears. */
export const SCROLL_TOP_THRESHOLD = 400;

/**
 * Floating "back to top" control. It fades in once the reader has scrolled
 * past SCROLL_TOP_THRESHOLD and its arrow keeps a gentle upward nudge so the
 * direction it travels is obvious at a glance.
 */
export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > SCROLL_TOP_THRESHOLD);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const toTop = () => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Scroll back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`scroll-top-button ${visible ? "" : "pointer-events-none translate-y-3 opacity-0"}`}
    >
      <ArrowUp className="scroll-top-arrow h-5 w-5" aria-hidden="true" />
    </button>
  );
}
