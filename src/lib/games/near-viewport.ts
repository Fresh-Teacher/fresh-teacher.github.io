import { useEffect, useRef, useState } from "react";

// One observer for every card: a cover is requested only when its card is on or close to
// the screen, so visitors on metered data do not pay for pictures they never scroll to.
const waiting = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;

function sharedObserver() {
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const reveal = waiting.get(entry.target);
      waiting.delete(entry.target);
      observer?.unobserve(entry.target);
      reveal?.();
    }
  }, { rootMargin: "300px" });
  return observer;
}

/** Becomes true once the element is near the screen; `immediate` skips the wait. */
export function useNearViewport<T extends Element>(immediate: boolean) {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(immediate);

  useEffect(() => {
    const element = ref.current;
    if (near || !element) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    waiting.set(element, () => setNear(true));
    sharedObserver().observe(element);
    return () => {
      waiting.delete(element);
      observer?.unobserve(element);
    };
  }, [near]);

  return [ref, near] as const;
}
