import { describe, expect, it } from 'vitest';
import { league } from '../../domain/league';
import { career } from '../../domain/career';
import { STRINGS } from '../../i18n/strings';
import { bragSpec } from './bragSpec';

const spec = (id: number) => {
  const player = league.players.find((p) => p.id === id);
  if (!player) throw new Error(`no player ${id}`);
  const he = bragSpec(league, player, STRINGS.he, (p) => p.name.he, 'he');
  return { he, career: career(league, player) };
};

describe('the card to brag with', () => {
  it('shows every trophy of a champion, and the medals of whoever has no title', () => {
    for (const { id } of league.players) {
      const { he, career: c } = spec(id);
      expect(he.pictures).toHaveLength(c.titles || c.podiums);
      expect(he.counts.every((x) => x.place === null)).toBe(c.podiums === 0);
      if (c.podiums) expect(he.counts.map((x) => x.value)).toEqual([c.titles, c.seconds, c.thirds]);
      else expect(he.counts.every((x) => x.value > 0)).toBe(true);
    }
  });

  it('leads with the greatest record held', () => {
    expect(spec(4).he.record?.label).toContain(STRINGS.he.mostTitles);
  });
});
