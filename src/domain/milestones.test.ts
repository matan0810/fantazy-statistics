import { describe, expect, it } from 'vitest';
import type { League, Result } from '../../shared/types';
import { league } from './league';
import { milestones, milestonesOfSeason } from './milestones';
import { progress } from './progress';
import { timeline } from './timeline';

const all = milestones(league);
const tournaments = progress(league, new Set(['ucl', 'world-cup', 'euro']));

describe('milestones, on the real data', () => {
  it('has something for every player', () => {
    const honoured = new Set(all.map((m) => m.placing.player.id));
    expect(league.players.filter((p) => !honoured.has(p.id))).toEqual([]);
  });

  it('gives a season one jump at most, never to the champion or the last', () => {
    for (const season of timeline(league)) {
      const jumps = milestonesOfSeason(league, season).filter((m) => m.kind === 'jump');
      expect(jumps.length).toBeLessThanOrEqual(1);
      const last = league.results.filter((r) => r.season === season.id).length;
      for (const m of jumps) {
        expect(m.placing.result.rank).toBeGreaterThan(1);
        expect(m.placing.result.rank).toBeLessThan(last);
        expect(m.value).toBe(m.to - m.from);
      }
    }
  });

  it('leaves out seasons that cannot tell: few players, or points that were lost', () => {
    const judged = all.filter((m) => m.kind === 'jump' || m.kind === 'best');
    for (const { placing } of judged) {
      const table = league.results.filter((r) => r.season === placing.season.id);
      expect(table.length).toBeGreaterThanOrEqual(4);
      expect(table.every((r) => r.points !== null)).toBe(true);
    }
  });

  it('finds the jumps and whoever has the most', () => {
    expect(tournaments.latestJump).toMatchObject({ value: 21, placing: { player: { id: 5 } } });
    expect(tournaments.biggestJump).toMatchObject({
      from: -29,
      to: 11,
      placing: { player: { id: 7 }, season: { id: 21 } },
    });
    expect(tournaments.mostJumps).toMatchObject({ value: 3, players: [{ id: 6 }] });
    expect(tournaments.mostBests).toMatchObject({ value: 3, players: [{ id: 1 }] });
  });

  it('finds the comeback, and the fight for one point far from the title', () => {
    expect(tournaments.comeback).toMatchObject({ value: 8, placing: { player: { id: 3 } } });
    expect(tournaments.battle).toMatchObject({
      value: 1,
      ahead: { player: { id: 6 }, result: { rank: 4 } },
      behind: { player: { id: 2 } },
    });
  });
});

describe('milestones, on seasons made up', () => {
  const [a, b, c, d] = league.players;
  const play = (...tables: number[][]): League => ({
    ...league,
    seasons: tables.map((_, i) => ({
      id: i + 1,
      competition: 'ucl',
      year: 2001 + i,
      pointsLost: false,
    })),
    results: tables.flatMap((points, i) =>
      [a, b, c, d].map((p, at): Result => {
        const own = points[at] ?? 0;
        return {
          season: i + 1,
          player: p?.id ?? 0,
          rank: 1 + points.filter((x) => x > own).length,
          points: own,
          team: null,
          coach: null,
        };
      }),
    ),
  });
  const kinds = (made: League, season: number) =>
    milestones(made)
      .filter((m) => m.placing.season.id === season)
      .map((m) => `${m.kind} ${m.placing.player.id}`);

  it('is not moved by a year in which everyone scored more', () => {
    expect(kinds(play([100, 80, 60, 40], [200, 160, 120, 80]), 2)).toEqual([]);
  });

  it('asks for two seasons before a personal best, and one before a jump', () => {
    const made = play([100, 80, 60, 40], [100, 90, 60, 40], [100, 98, 60, 40]);
    expect(kinds(made, 1)).toEqual([]);
    expect(kinds(made, 2)).toEqual([`jump ${b?.id}`]);
    expect(kinds(made, 3)).toEqual([`jump ${b?.id}`, `best ${b?.id}`]);
  });

  it('counts the fifth season', () => {
    const made = play(...Array<number[]>(5).fill([100, 80, 60, 40]));
    expect(kinds(made, 5)).toEqual([a, b, c, d].map((p) => `seasons ${p?.id}`));
  });
});
