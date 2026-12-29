import { describe, expect, it } from 'vitest';
import { placeCard } from './place';

const card = { width: 300, height: 160 };
const phone = { width: 320, height: 640 };
const desktop = { width: 1280, height: 800 };

describe('placeCard', () => {
  it('goes under what is at the top, centred on it', () => {
    expect(placeCard({ left: 600, top: 10, width: 80, height: 50 }, card, desktop)).toEqual({
      left: 490,
      top: 74,
    });
  });

  it('goes above what is at the bottom', () => {
    expect(placeCard({ left: 100, top: 578, width: 70, height: 62 }, card, phone).top).toBe(404);
  });

  it('stays inside the screen at both ends', () => {
    const at = (left: number) =>
      placeCard({ left, top: 10, width: 44, height: 44 }, card, desktop).left;
    expect(at(10)).toBe(12);
    expect(at(1230)).toBe(968);
  });
});
