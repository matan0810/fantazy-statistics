import type { heroSpot } from '../../domain/heroSpots';
import { inSheet } from '../../domain/spin';

/**
 * How many pixels of each side melt into the picture around it. Fewer than the room left around a
 * trophy at rest, or the still one shows through beside the one that turns.
 */
const FEATHER = 10;

/** White in the middle and nothing at the edges, so no seam shows. */
function melt(context: CanvasRenderingContext2D, w: number, h: number) {
  context.globalCompositeOperation = 'destination-in';
  for (const [x, y] of [
    [w, 0],
    [0, h],
  ] as const) {
    const fade = context.createLinearGradient(0, 0, x, y);
    const part = FEATHER / (x || y);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(part, '#000');
    fade.addColorStop(1 - part, '#000');
    fade.addColorStop(1, 'transparent');
    context.fillStyle = fade;
    context.fillRect(0, 0, w, h);
  }
}

/**
 * One picture of a trophy's turn, in place over the hero picture: on the page's own ground, and by
 * day melting into the still around it.
 */
export function paintTurn(
  canvas: HTMLCanvasElement,
  sheet: HTMLImageElement,
  n: number,
  { frame: { w, h } }: ReturnType<typeof heroSpot>,
) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const page = getComputedStyle(canvas);
  const from = inSheet(n, { width: w, height: h });
  context.globalCompositeOperation = 'source-over';
  context.fillStyle = page.getPropertyValue('--ink');
  context.fillRect(0, 0, w, h);
  // In the dark the pictures' black gives way to the ground, as the still's does. There the edges
  // are left as they are: they match the still, and melting so dark a ground rounds it darker yet.
  const dark = page.getPropertyValue('--picture-blend').trim() === 'lighten';
  if (dark) context.globalCompositeOperation = 'lighten';
  context.drawImage(sheet, from.x, from.y, w, h, 0, 0, w, h);
  if (!dark) melt(context, w, h);
}
