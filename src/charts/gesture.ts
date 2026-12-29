import { indexAt, type Frame } from './geometry';
import { isZoomed, panView, zoomView, type View } from './zoom';

/** Further than this it is a drag, and no press. */
const SLACK_PX = 4;
/** Fingers closer than this say nothing about a zoom. */
const PINCH_PX = 10;

/** Whatever holds the chart, a finger, two or a mouse, and what it did to the view so far. */
export interface Gesture {
  /** Where each one is now, across the chart, by its id. */
  pointers: ReadonlyMap<number, number>;
  /** What was seen when one last came or went, and where they were then: a drag goes on from there. */
  startView: View;
  startX: number;
  startDistance: number;
  view: View;
  /** It was dragged, so letting go is not a press. */
  moved: boolean;
}

export const atRest = (view: View): Gesture => begin(new Map(), view, false);

function begin(pointers: ReadonlyMap<number, number>, view: View, moved: boolean): Gesture {
  const [first = 0, second] = pointers.values();
  const pinching = pointers.size === 2 && second !== undefined;
  return {
    pointers,
    startView: view,
    startX: first,
    startDistance: pinching ? Math.abs(first - second) : 0,
    view,
    moved,
  };
}

/** One more is down, at `x`. */
export const press = (g: Gesture, id: number, x: number, view: View): Gesture =>
  begin(new Map(g.pointers).set(id, x), view, false);

/** One was let go. The other goes on from the view as it is now, not as it was before both. */
export function release(g: Gesture, id: number): Gesture {
  if (!g.pointers.has(id)) return g;
  const pointers = new Map(g.pointers);
  pointers.delete(id);
  return begin(pointers, g.view, g.moved);
}

/** One of them is at `x` now: two zoom, and one pans what is zoomed. */
export function move(g: Gesture, id: number, x: number, frame: Frame, columns: number): Gesture {
  if (!g.pointers.has(id)) return g;
  const pointers = new Map(g.pointers).set(id, x);
  const [first = 0, second = 0] = pointers.values();
  const { startView: from } = g;
  if (pointers.size === 2) {
    if (g.startDistance <= PINCH_PX) return { ...g, pointers };
    const factor = g.startDistance / Math.max(Math.abs(first - second), 1);
    const middle = indexAt({ ...frame, view: from }, (first + second) / 2);
    return { ...g, pointers, moved: true, view: zoomView(from, factor, middle, columns) };
  }
  if (pointers.size > 2) return { ...g, pointers };
  const moved = g.moved || Math.abs(first - g.startX) > SLACK_PX;
  if (!moved || !isZoomed(from, columns)) return { ...g, pointers, moved };
  const at = (px: number) => indexAt({ ...frame, view: from }, px);
  return { ...g, pointers, moved, view: panView(from, at(g.startX) - at(first), columns) };
}
