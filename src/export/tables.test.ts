import { describe, expect, it } from 'vitest';
import { league } from '../domain/league';
import { medalTable } from '../domain/career';
import { seasonById, standings } from '../domain/stats';
import { STRINGS } from '../i18n/strings';
import { leagueData, leagueSheets, medalSheet, standingsSheet } from './tables';

const t = STRINGS.he;
const name = (p: { name: { he: string } }) => p.name.he;

describe('the tables of the spreadsheets', () => {
  it('has a season with its gaps', () => {
    const season = seasonById(league, 4);
    if (!season) throw new Error('missing season');
    const { head, rows } = standingsSheet(standings(league, season), t, name);
    expect(head).toEqual(['מקום', 'שחקן', 'קבוצה', 'מאמן', 'נקודות', 'פער מהראשון']);
    expect(rows[0]).toEqual([1, 'מתן', 'FC agvaniya', 'לביא', 582, null]);
    expect(rows).toHaveLength(4);
  });

  it('has the medal table in order', () => {
    expect(medalSheet(medalTable(league), t, name).rows[0]).toEqual([1, 'מתן', 23, 11, 8, 2, 21]);
  });

  it('has every result of the league, and a heading for every column, in each language', () => {
    for (const strings of Object.values(STRINGS)) {
      const [seasons, medals] = leagueSheets(league, strings, name);
      expect(seasons?.rows).toHaveLength(league.results.length);
      expect(medals?.rows).toHaveLength(medalTable(league).length);
      for (const sheet of [seasons, medals])
        for (const row of sheet?.rows ?? []) expect(row).toHaveLength(sheet?.head.length ?? 0);
    }
  });
});

describe('the league as data', () => {
  it('has every result, by names and without the numbers of the site', () => {
    const data = leagueData(league, new Date('2026-01-02T03:04:05Z'));
    expect(data.seasons.flatMap((s) => s.results)).toHaveLength(league.results.length);
    expect(data.downloadedAt).toBe('2026-01-02T03:04:05.000Z');
    expect(JSON.stringify(data)).not.toMatch(/"(?:id|playerId|seasonId|color|medal)"/);
  });
});
