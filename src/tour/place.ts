export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Between the light and the card, and between the card and the edge of the screen. */
const GAP = 14;
const EDGE = 12;

/**
 * Where a card about the lit part goes: under it, or above it when it is in the lower half of the
 * screen, centred on it as far as the screen allows.
 */
export function placeCard(
  lit: Box,
  card: { width: number; height: number },
  screen: { width: number; height: number },
): { left: number; top: number } {
  const keep = (at: number, size: number, room: number) =>
    Math.max(EDGE, Math.min(at, room - size - EDGE));
  const low = lit.top + lit.height / 2 > screen.height / 2;
  const top = low ? lit.top - GAP - card.height : lit.top + lit.height + GAP;
  return {
    left: keep(lit.left + lit.width / 2 - card.width / 2, card.width, screen.width),
    top: keep(top, card.height, screen.height),
  };
}
