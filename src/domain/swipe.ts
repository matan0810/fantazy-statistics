/** How far a finger goes before it is a swipe, and how much flatter than tall its way is. */
const FAR = 56;
const FLAT = 2;
/** The screen's edges belong to the phone's own back gesture. */
const EDGE = 28;
const SLOW_MS = 700;

export interface Stroke {
  x: number;
  y: number;
  toX: number;
  toY: number;
  ms: number;
  /** The screen's width. */
  width: number;
}

/** The side a finger swiped to, or null when it scrolled, rested or came from the edge. */
export function swipeOf({ x, y, toX, toY, ms, width }: Stroke): 'left' | 'right' | null {
  if (x < EDGE || x > width - EDGE || ms > SLOW_MS) return null;
  const dx = toX - x;
  if (Math.abs(dx) < FAR || Math.abs(dx) < FLAT * Math.abs(toY - y)) return null;
  return dx > 0 ? 'right' : 'left';
}
