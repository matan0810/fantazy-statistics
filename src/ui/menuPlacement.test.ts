import { describe, expect, it } from 'vitest';
import { opensUp, shiftIntoView } from './menuPlacement';

describe('keeping a menu on screen', () => {
  it('leaves a menu that fits where it is', () => {
    expect(shiftIntoView(40, 300, 390)).toBe(0);
  });

  it('moves a menu back from either edge', () => {
    expect(shiftIntoView(173, 433, 390)).toBe(-55);
    expect(shiftIntoView(-80, 180, 390)).toBe(92);
  });

  it('keeps the start of a menu wider than the screen on screen', () => {
    expect(shiftIntoView(0, 500, 390)).toBe(12);
  });
});

describe('opening a menu up or down', () => {
  const view = { top: 80, bottom: 720 };

  it('opens under its button when it fits there', () => {
    expect(opensUp({ top: 200, bottom: 244 }, 220, view)).toBe(false);
  });

  it('opens above a button near the end of the screen', () => {
    expect(opensUp({ top: 600, bottom: 644 }, 220, view)).toBe(true);
  });

  it('takes the larger side when it fits on neither', () => {
    expect(opensUp({ top: 100, bottom: 144 }, 700, view)).toBe(false);
  });
});
