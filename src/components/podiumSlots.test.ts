import { describe, expect, it } from 'vitest';
import { podiumSlots } from './podiumSlots';

describe('podiumSlots', () => {
  it('builds second, first, third from left to right', () => {
    const slots = podiumSlots([
      { place: 1 as const },
      { place: 2 as const },
      { place: 3 as const },
    ]);
    expect(slots.map((s) => s.place)).toEqual([2, 1, 3]);
  });

  it('keeps the slot of a place nobody is on record for', () => {
    const slots = podiumSlots([{ place: 1 as const }]);
    expect(slots.map((s) => s.entry === undefined)).toEqual([true, false, true]);
  });
});
