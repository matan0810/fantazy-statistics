import { useCallback } from 'react';
import { useLook, type Look } from './look';

type Rgb = [number, number, number];

const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Relative luminance, as the accessibility guidelines (WCAG) define it. */
function luminance(colour: Rgb): number {
  const [r = 0, g = 0, b = 0] = colour.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [dark = 0, light = 0] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

/** The light page's colour, --ink in src/styles/global.css (a test compares them). */
export const LIGHT_PAGE = '#f6f2e9';
/** A little over the 3 to 1 that a line or a dot needs to be seen. */
const ENOUGH = 3.2;

/**
 * An identity colour as it is drawn: players' and competitions' colours were chosen for the
 * dark page, so on the light one each is deepened, only as far as it needs, and keeps its hue.
 */
export function tint(colour: string, look: Look): string {
  if (look === 'dark' || !/^#[0-9a-f]{6}$/i.test(colour)) return colour;
  let shade = colour;
  for (let keep = 0.98; contrast(shade, LIGHT_PAGE) < ENOUGH && keep > 0; keep -= 0.02)
    shade = `#${rgb(colour)
      .map((v) =>
        Math.round(v * keep)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  return shade;
}

export function useTint() {
  const look = useLook();
  return useCallback((colour: string) => tint(colour, look), [look]);
}
