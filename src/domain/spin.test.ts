import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPETITION_IDS } from '../../shared/types';
import { HERO_TROPHIES, heroSpot } from './heroSpots';
import { pictureAt, restNear, showing, SPIN_FRAME, SPINS } from './spin';

const cup = SPINS.ucl;
const salver = SPINS['ligat-haal'];

describe('a trophy that turns', () => {
  it('goes round for ever, either way', () => {
    expect([0, 23, 24, 25.2, -1].map((at) => pictureAt(cup, at))).toEqual([0, 23, 0, 1, 23]);
  });

  it('swings only as far as it has pictures', () => {
    expect([-5, 0, 6, 99].map((at) => pictureAt(salver, at))).toEqual([0, 0, 6, 12]);
  });

  it('comes to rest where it is nearest', () => {
    expect([restNear(cup, 5), restNear(cup, 20), restNear(cup, -30)]).toEqual([0, 24, -24]);
    expect(restNear(salver, 11)).toBe(6);
  });

  it.each(COMPETITION_IDS)('%s shows itself off from rest to rest', (id) => {
    const spin = SPINS[id];
    expect(pictureAt(spin, showing(spin, 0))).toBe(spin.rest);
    expect(pictureAt(spin, showing(spin, 1))).toBe(spin.rest);
  });
});

/** The size of a WebP picture, from its header. */
function sizeOf(file: Buffer): [number, number] {
  const kind = file.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1];
  if (kind === 'VP8 ') return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
  throw new Error(`Unexpected kind of WebP: ${kind}`);
}

describe.each(['light', 'dark'])('the sheets of the %s look', (look) => {
  it.each(COMPETITION_IDS)('%s has every picture', (id) => {
    const file = new URL(`../../public/spins/${look}/${id}.webp`, import.meta.url);
    expect(existsSync(file)).toBe(true);
    const { width, height, columns } = SPIN_FRAME;
    const rows = Math.ceil(SPINS[id].steps / columns);
    expect(sizeOf(readFileSync(file))).toEqual([width * columns, height * rows]);
  });

  it.each(HERO_TROPHIES.flatMap((id) => [[id, 'wide'] as const, [id, 'phone'] as const]))(
    '%s in the hero picture (%s) has every picture',
    (id, layout) => {
      const file = new URL(`../../public/spins/${look}/hero-${layout}-${id}.webp`, import.meta.url);
      const { x, y, w, h, width, height, frame } = heroSpot(layout, id);
      expect([x >= 0, y >= 0, x + w <= width, y + h <= height]).toEqual([true, true, true, true]);
      const rows = Math.ceil(SPINS[id].steps / SPIN_FRAME.columns);
      expect(sizeOf(readFileSync(file))).toEqual([frame.w * SPIN_FRAME.columns, frame.h * rows]);
    },
  );
});
