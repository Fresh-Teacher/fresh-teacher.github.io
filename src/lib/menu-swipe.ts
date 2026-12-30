export type TouchPosition = { clientX: number; clientY: number };

/** Close only for a deliberate horizontal left swipe, never vertical scrolling. */
export function isMenuCloseSwipe(start: TouchPosition, end: TouchPosition): boolean {
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  return dx <= -60 && Math.abs(dx) >= Math.abs(dy) * 1.5;
}