import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOURS } from '../../shared/medals';
import players from '../data/players.json';
import { COMPETITIONS } from '../domain/competitions';
import { LOOK_KEY } from './look';
import { contrast, LIGHT_PAGE, tint } from './tint';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const DARK_PAGE = '#090909';
const colours = [...players, ...COMPETITIONS].map((c) => c.color);

describe('identity colours', () => {
  it.each(colours)('%s is seen on the light page and unchanged on the dark one', (colour) => {
    expect(contrast(tint(colour, 'light'), LIGHT_PAGE)).toBeGreaterThanOrEqual(3);
    expect(tint(colour, 'dark')).toBe(colour);
  });

  it('stay apart from each other after deepening', () => {
    expect(new Set(players.map((p) => tint(p.color, 'light'))).size).toBe(players.length);
  });

  it('to choose from are told apart by eye, on either page', () => {
    // Distance in Oklab, where equal steps look equal; about 2 is the least an eye can tell.
    const lab = (hex: string) => {
      const [r = 0, g = 0, b = 0] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b);
      const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
      const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
      return [
        0.2105 * l + 0.7936 * m - 0.0041 * s,
        1.978 * l - 2.4286 * m + 0.4506 * s,
        0.0259 * l + 0.7828 * m - 0.8087 * s,
      ];
    };
    const apart = (a: string, b: string) => {
      const other = lab(b);
      return 100 * Math.hypot(...lab(a).map((v, i) => v - (other[i] ?? 0)));
    };
    for (const look of ['light', 'dark'] as const)
      COLOURS.forEach((a, i) => {
        for (const b of COLOURS.slice(i + 1))
          expect(apart(tint(a, look), tint(b, look)), `${a} ${b} ${look}`).toBeGreaterThan(5);
      });
    for (const colour of COLOURS) expect(contrast(colour, DARK_PAGE)).toBeGreaterThanOrEqual(3);
  });

  it('are measured against the page as it is', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(/:root \{[^}]*--ink: (#\w{6})/.exec(read('src/styles/global.css'))?.[1]).toBe(
      LIGHT_PAGE,
    );
  });
});

it('the script that runs before the page reads the same saved choice', () => {
  expect(read('public/look.js')).toContain(`'${LOOK_KEY}'`);
});
