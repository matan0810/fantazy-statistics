import { describe, expect, it } from 'vitest';
import type { Frame } from './geometry';
import { atRest, move, press, release } from './gesture';
import { fullView } from './zoom';

const COLUMNS = 11;
const full = fullView(COLUMNS);
/** A pixel is a tenth of a season when all of them are seen. */
const frame: Frame = {
  width: 100,
  height: 100,
  padTop: 0,
  padBottom: 0,
  padStart: 0,
  padEnd: 0,
  maxRank: 5,
  view: full,
};
const drag = (g: ReturnType<typeof atRest>, id: number, x: number) =>
  move(g, id, x, frame, COLUMNS);

/** Two fingers that opened from 40 pixels to 80 around the middle. */
const pinched = () => {
  const both = press(press(atRest(full), 1, 30, full), 2, 70, full);
  return drag(drag(both, 1, 10), 2, 90);
};

describe('a gesture on the chart', () => {
  it('zooms with two fingers around the point between them', () => {
    const { view, moved } = pinched();
    expect(view).toEqual({ from: 2.5, to: 7.5 });
    expect(moved).toBe(true);
  });

  it('keeps the zoom when one finger is lifted before the other', () => {
    const one = release(pinched(), 2);
    expect(one.view).toEqual({ from: 2.5, to: 7.5 });
    // The finger that stayed trembles, and then drags on from where it is.
    expect(drag(one, 1, 10).view).toEqual({ from: 2.5, to: 7.5 });
    expect(drag(one, 1, 30).view).toEqual({ from: 1.5, to: 6.5 });
    expect(release(one, 1).moved, 'lifting it is no press').toBe(true);
  });

  it('goes on with the two that are left of three', () => {
    const three = press(pinched(), 3, 50, { from: 2.5, to: 7.5 });
    expect(drag(three, 3, 60).view).toEqual({ from: 2.5, to: 7.5 });
    const two = release(three, 3);
    expect(two.startDistance).toBe(80);
    expect(drag(two, 2, 90).view).toEqual({ from: 2.5, to: 7.5 });
  });

  it('pans what is zoomed with one, and only past a little slack', () => {
    const held = press(atRest(full), 1, 50, { from: 2, to: 6 });
    expect(drag(held, 1, 53)).toMatchObject({ moved: false, view: { from: 2, to: 6 } });
    expect(drag(held, 1, 25)).toMatchObject({ moved: true, view: { from: 3, to: 7 } });
    expect(drag(held, 1, 500).view).toEqual({ from: 0, to: 4 });
  });

  it('moves nothing when every season is in sight, or for one that is not down', () => {
    expect(drag(press(atRest(full), 1, 50, full), 1, 10)).toMatchObject({
      moved: true,
      view: full,
    });
    expect(drag(atRest(full), 9, 10)).toEqual(atRest(full));
    expect(release(atRest(full), 9)).toEqual(atRest(full));
  });
});
