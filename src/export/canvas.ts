import { enamel } from '../ui/enamel';

/**
 * What the pictures the site draws share: the page's colours and typefaces, and a pen that
 * writes in the reading direction. No libraries, works offline.
 */

export const INK = '#090909';
export const IVORY = '#f0eadf';
export const MUTED = '#bdb6a8';
export const FAINT = '#9a9386';
export const GOLD = '#c8a96a';
export const LINE = '#26231e';
export const METAL: Record<number, string> = { 1: GOLD, 2: '#bfc3c9', 3: '#b98a62' };
export const TITLE = '"Hall Title", serif';
export const LABEL = '"Hall Label", "Hall Text", sans-serif';
export const BODY = '"Hall Text", sans-serif';
/** Where the picture came from, written at its foot. */
export const SITE = __SITE_NAME__;

export async function fontsReady() {
  if (!('fonts' in document)) return;
  const sample = 'אבג 123 abc';
  await Promise.allSettled(
    [TITLE, LABEL, BODY].map((family) => document.fonts.load(`40px ${family}`, sample)),
  );
}

/** A picture ready to draw, or null: a missing one must not cost the reader the rest. */
export async function loadImage(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const image = new Image();
  image.src = src;
  return image.decode().then(
    () => image,
    () => null,
  );
}

/** A player's medal as the page shows it: the gold, over glass of their colour. */
export function drawMedal(
  ctx: CanvasRenderingContext2D,
  medal: HTMLImageElement,
  colour: string,
  x: number,
  y: number,
  size: number,
) {
  ctx.beginPath();
  ctx.arc(x, y, (size / 2) * 0.955, 0, Math.PI * 2);
  ctx.fillStyle = enamel(colour);
  ctx.fill();
  ctx.drawImage(medal, x - size / 2, y - size / 2, size, size);
}

interface Pen {
  font: string;
  fill: string;
  align?: CanvasTextAlign;
  max?: number;
}

/** A black sheet inside a gold hairline frame, and the pen to write on it. */
export function sheet(width: number, height: number, rtl: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(200,169,106,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(36.5, 36.5, width - 73, height - 73);

  /** One line of text, in the middle of `x` unless said; past `max` it is cut with an ellipsis. */
  const text = (s: string, x: number, y: number, { font, fill, align = 'center', max }: Pen) => {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.direction = rtl ? 'rtl' : 'ltr';
    let out = s;
    if (max)
      while (out.length > 1 && ctx.measureText(out).width > max) out = `${out.slice(0, -2)}…`;
    ctx.fillText(out, x, y);
  };
  /** The largest size, up to `size`, at which a line fits: a long title shrinks, not cut. */
  const fit = (s: string, size: number, family: string, max: number) => {
    ctx.font = `${size}px ${family}`;
    return `${Math.min(size, (size * max) / ctx.measureText(s).width)}px ${family}`;
  };
  return { canvas, ctx, text, fit };
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not draw the image'))),
      'image/png',
    ),
  );
}
