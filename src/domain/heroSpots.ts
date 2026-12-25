import spots from './heroSpots.json';
import { SPIN_FRAME } from './spin';

/** The hero picture is drawn twice, for a wide screen and for a phone. */
export type HeroLayout = 'wide' | 'phone';

/** The trophies in the hero picture, from its left to its right. */
export const HERO_TROPHIES = ['euro', 'ucl', 'world-cup'] as const;
export type HeroTrophy = (typeof HERO_TROPHIES)[number];

/** The pictures of a turn are drawn at three quarters of the still's size. */
const SCALE = 0.75;

/** The part of the hero picture that is drawn anew as one of its trophies turns, in its pixels. */
export function heroSpot(layout: HeroLayout, id: HeroTrophy) {
  const { width, height, [id]: spot } = spots[layout];
  const [x = 0, y = 0, w = 0, h = 0] = spot;
  return { x, y, w, h, width, height, frame: { w: w * SCALE, h: h * SCALE } };
}

/** Where a picture of the turn is in its sheet. */
export const inSheet = (n: number, frame: { w: number; h: number }) => ({
  x: (n % SPIN_FRAME.columns) * frame.w,
  y: Math.floor(n / SPIN_FRAME.columns) * frame.h,
});
