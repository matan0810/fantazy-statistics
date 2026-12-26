import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOURS } from '../../shared/medals';
import players from '../data/players.json';
import { COMPETITIONS } from '../domain/competitions';
import { COLOURS as SITE_COLOURS } from './look';
import { contrast, LIGHT_PAGE, tint } from './tint';
import { SAVED } from '../saved';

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

describe('the colours of the site', () => {
  const css = read('src/styles/global.css') + read('src/styles/colours.css');
  const block = (selector: string) => {
    const at = css.indexOf(`${selector} {`);
    if (at < 0) throw new Error(`No rule for ${selector}`);
    const body = css.slice(at, css.indexOf('}', at));
    return Object.fromEntries(
      [...body.matchAll(/--([\w-]+): (#\w{6});/g)].map((m) => [m[1], m[2]]),
    );
  };
  const base = { light: block(':root'), dark: block(":root[data-look='dark']") };
  const token = (all: Record<string, string | undefined>, name: string) => {
    const value = all[name];
    if (!value) throw new Error(`No token ${name}`);
    return value;
  };

  it.each(SITE_COLOURS.flatMap((c) => [[c, 'light'] as const, [c, 'dark'] as const]))(
    '%s can be read in the %s look',
    (colour, look) => {
      const own =
        colour === 'gold'
          ? {}
          : block(`:root${look === 'dark' ? "[data-look='dark']" : ''}[data-colour='${colour}']`);
      const all = { ...base[look], ...own };
      for (const ground of ['ink', 'surface', 'surface-raised', 'surface-hover'])
        for (const text of ['text', 'muted', 'gold-text'])
          expect(
            contrast(token(all, text), token(all, ground)),
            `${text} on ${ground}`,
          ).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token(all, 'gold'), token(all, 'ink'))).toBeGreaterThanOrEqual(3);
      expect(contrast(token(all, 'fill'), token(all, 'ink'))).toBeGreaterThanOrEqual(4.5);
      // The pictures' black must be the darkest thing on a dark page.
      if (look === 'dark')
        for (const i of [1, 3, 5])
          expect(parseInt(token(all, 'ink').slice(i, i + 2), 16)).toBeGreaterThanOrEqual(9);
      if (look === 'light')
        for (const c of colours)
          expect(contrast(tint(c, look), token(all, 'ink'))).toBeGreaterThanOrEqual(3);
    },
  );
});

it('the script that runs before the page reads the same saved choice', () => {
  const script = read('public/look.js');
  expect(script).toContain(`'${SAVED.look}'`);
  expect(script).toContain(`'${SAVED.colour}'`);
  expect(script).toContain(`(${SITE_COLOURS.filter((c) => c !== 'gold').join('|')})`);
});
