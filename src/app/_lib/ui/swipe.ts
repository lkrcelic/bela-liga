// What counts as a swipe sideways, for every screen that takes one: at least 60 px, and clearly more sideways than up or
// down, so a tap that slips and a scroll do nothing. Which way the finger went, or null.
export function swipeDirection(dx: number, dy: number): "left" | "right" | null {
  if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return null;
  return dx < 0 ? "left" : "right";
}
