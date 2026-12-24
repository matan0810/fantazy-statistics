import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import players from '../data/players.json';
import { COMPETITIONS } from '../domain/competitions';
import { LOOK_KEY } from './look';
import { contrast, LIGHT_PAGE, tint } from './tint';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const colours = [...players, ...COMPETITIONS].map((c) => c.color);

describe('identity colours', () => {
  it.each(colours)('%s is seen on the light page and unchanged on the dark one', (colour) => {
    expect(contrast(tint(colour, 'light'), LIGHT_PAGE)).toBeGreaterThanOrEqual(3);
    expect(tint(colour, 'dark')).toBe(colour);
  });

  it('stay apart from each other after deepening', () => {
    expect(new Set(players.map((p) => tint(p.color, 'light'))).size).toBe(players.length);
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
