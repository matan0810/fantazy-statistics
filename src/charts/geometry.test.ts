import { describe, expect, it } from 'vitest';
import type { RankPoint } from '../domain/rankChart';
import { indexAt, labelStep, linePaths, nearestPoint, xOf, yOf, type Frame } from './geometry';

const frame: Frame = {
  width: 400,
  height: 200,
  padTop: 0,
  padBottom: 0,
  padStart: 0,
  padEnd: 0,
  maxRank: 5,
  view: { from: 0, to: 4 },
};
const pt = (index: number, rank: number) => ({ index, rank }) as RankPoint;

describe('chart geometry', () => {
  it('runs time left to right and puts first place at the top', () => {
    expect(xOf(frame, 0)).toBe(0);
    expect(xOf(frame, 4)).toBe(400);
    expect(yOf(frame, 1)).toBe(0);
    expect(yOf(frame, 5)).toBe(200);
  });

  it('follows the zoomed view, and indexAt inverts xOf', () => {
    const zoomed = { ...frame, view: { from: 1, to: 3 } };
    expect(xOf(zoomed, 1)).toBe(0);
    expect(xOf(zoomed, 3)).toBe(400);
    expect(indexAt(zoomed, 200)).toBe(2);
  });

  it('draws consecutive seasons as one curve and bridges a missed season', () => {
    const { solid, bridges } = linePaths(frame, [pt(0, 1), pt(1, 2), pt(3, 1), pt(4, 3)]);
    expect(solid).toHaveLength(2);
    expect(bridges).toHaveLength(1);
    expect(solid[0]?.startsWith('M0,0C')).toBe(true);
  });

  it('draws nothing solid for a single season', () => {
    expect(linePaths(frame, [pt(2, 3)]).solid).toEqual([]);
  });

  it('thins the season labels when they would crowd', () => {
    expect(labelStep(1000, 10)).toBe(1);
    expect(labelStep(300, 10)).toBe(3);
  });
});

describe('what a finger is on', () => {
  const at = (index: number, rank: number) => ({ index, rank }) as unknown as RankPoint;
  const f: Frame = {
    width: 350,
    height: 250,
    padTop: 18,
    padBottom: 32,
    padStart: 30,
    padEnd: 20,
    maxRank: 6,
    view: { from: 0, to: 6 },
  };
  const a = { points: [at(0, 1), at(1, 2), at(8, 1)] };
  const b = { points: [at(0, 5), at(1, 6)] };

  it('is the season under it, and there the closest line', () => {
    expect(nearestPoint(f, [a, b], 85, 60)).toMatchObject({ line: a, point: { index: 1 } });
    expect(nearestPoint(f, [a, b], 85, 200)).toMatchObject({ line: b, point: { index: 1 } });
    expect(nearestPoint(f, [a, b], 35, 160)).toMatchObject({ line: b, point: { index: 0 } });
  });

  it('is never a season out of view, and nothing where there is nothing', () => {
    expect(nearestPoint(f, [a], 340, 20)).toMatchObject({ point: { index: 1 } });
    expect(nearestPoint(f, [], 85, 60)).toBeNull();
  });
});
