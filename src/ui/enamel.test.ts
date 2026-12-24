import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COLOURS, MEDALS, nextColour } from '../../shared/medals';
import { league } from '../domain/league';
import { STRINGS } from '../i18n/strings';
import { enamel, medalOf } from './enamel';

const files = (folder: string) =>
  readdirSync(new URL(`../../${folder}/`, import.meta.url))
    .filter((f) => /\.(webp|png)$/.test(f) && f !== 'logo.png')
    .map((f) => f.replace(/\.\w+$/, ''))
    .sort();

describe('medals', () => {
  it('each has a drawing, a picture and a name, and there is nothing else', () => {
    const names = [...MEDALS].sort();
    expect(files('public/medals')).toEqual(names);
    expect(files('art/masks')).toEqual(names);
    for (const { medals } of Object.values(STRINGS))
      expect(new Set(Object.values(medals)).size).toBe(MEDALS.length);
    for (const { colours } of Object.values(STRINGS))
      expect(new Set(Object.values(colours)).size).toBe(COLOURS.length);
  });

  it('every player has one of their own, and a colour of their own', () => {
    const worn = league.players.map(medalOf);
    expect(worn).not.toContain(undefined);
    expect(new Set(worn).size).toBe(league.players.length);
    const colours = league.players.map((p) => p.color.toLowerCase());
    expect(new Set(colours).size).toBe(colours.length);
    // One from outside the palette could never be chosen again once it is left.
    for (const colour of colours) expect(COLOURS).toContain(colour);
  });

  it('a player with no medal yet is not an error', () => {
    expect(medalOf({ medal: null })).toBeUndefined();
  });

  it('new players get colours nobody has, and go on when there are none left', () => {
    expect(nextColour([])).toBe(COLOURS[0]);
    expect(nextColour([COLOURS[0].toUpperCase()])).toBe(COLOURS[1]);
    expect(COLOURS).toContain(nextColour(COLOURS));
  });
});

describe('enamel', () => {
  it('is a deep shade of the same colour, and black for a grey', () => {
    expect(enamel('#d9566b')).toMatch(/^#[4-7][0-9a-f]{5}$/);
    const [r = 0, g = 0, b = 0] = (enamel('#c3cad4').match(/[0-9a-f]{2}/g) ?? []).map((v) =>
      parseInt(v, 16),
    );
    expect(Math.max(r, g, b)).toBeLessThan(48);
  });

  it('takes nothing but a colour', () => {
    expect(enamel('red;} body{')).toBe('#0a0a0b');
  });
});
