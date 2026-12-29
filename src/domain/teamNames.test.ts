import { describe, expect, it } from 'vitest';
import { league } from './league';
import { career } from './career';
import { teamNames } from './teamNames';

const namesOf = (he: string) => {
  const player = league.players.find((p) => p.name.he === he);
  if (!player) throw new Error(`no player ${he}`);
  return teamNames(career(league, player).history);
};

describe('team names', () => {
  it('keeps a name used twice once, at its best season', () => {
    const trek = namesOf('גבי').filter((n) => n.team.toLowerCase() === 'trek team');
    expect(trek.map((n) => [n.team, n.season.year, n.result.rank])).toEqual([
      ['TREK TEAM', 2022, 1],
    ]);
  });

  it('lists the newest first and leaves out seasons with no name', () => {
    const names = namesOf('נתי');
    const years = names.map((n) => n.season.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(names.every((n) => n.team.length > 0)).toBe(true);
  });

  it('covers every name of every player', () => {
    for (const player of league.players) {
      const { history } = career(league, player);
      const all = new Set(history.flatMap((h) => h.result.team?.toLowerCase() ?? []));
      expect(teamNames(history)).toHaveLength(all.size);
    }
  });
});
