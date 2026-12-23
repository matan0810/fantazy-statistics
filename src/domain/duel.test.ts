import { describe, expect, it } from 'vitest';
import { duel } from './duel';
import { headToHead } from './headToHead';
import { league } from './league';

describe('a duel between two players', () => {
  it('agrees with the head to head for every pair', () => {
    for (const { id } of league.players)
      for (const m of headToHead(league, id)) {
        const { sides, encounters } = duel(league, id, m.rival.id);
        expect([sides[0].wins, sides[1].wins]).toEqual([m.above, m.below]);
        expect(encounters).toHaveLength(m.above + m.below);
      }
  });

  it('is the same story from the other side', () => {
    const one = duel(league, 4, 2);
    const other = duel(league, 2, 4);
    expect(other.sides).toMatchObject([
      { wins: one.sides[1].wins, streak: one.sides[1].streak, titles: one.sides[1].titles },
      { wins: one.sides[0].wins, streak: one.sides[0].streak, titles: one.sides[0].titles },
    ]);
  });

  it('lists the newest first, and measures only seasons whose points are known', () => {
    const { encounters, sides } = duel(league, 4, 2);
    const years = encounters.map((e) => e.season.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    for (const e of encounters) expect(e.gap === null).toBe(e.season.pointsLost);
    const gaps = encounters.filter((e) => e.winner === 0).map((e) => e.gap ?? 0);
    expect(sides[0].biggest?.gap).toBe(Math.max(...gaps));
  });

  it('is empty for two who never met', () => {
    const players = [1, 9999] as const;
    expect(duel(league, ...players)).toMatchObject({ encounters: [], sides: [{ wins: 0 }, {}] });
  });
});
