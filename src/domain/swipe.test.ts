import { describe, expect, it } from 'vitest';
import { swipeOf, type Stroke } from './swipe';

const stroke = (over: Partial<Stroke>) =>
  swipeOf({ x: 200, y: 300, toX: 200, toY: 300, ms: 200, width: 390, ...over });

describe('swipeOf', () => {
  it('names the side a finger went to', () => {
    expect(stroke({ toX: 100 })).toBe('left');
    expect(stroke({ toX: 300, toY: 320 })).toBe('right');
  });

  it('leaves a scroll, a short move and a slow one alone', () => {
    expect(stroke({ toX: 120, toY: 380 })).toBeNull();
    expect(stroke({ toX: 160 })).toBeNull();
    expect(stroke({ toX: 100, ms: 900 })).toBeNull();
  });

  it("leaves the screen's edges to the phone", () => {
    expect(stroke({ x: 10, toX: 200 })).toBeNull();
    expect(stroke({ x: 385, toX: 200 })).toBeNull();
  });
});
