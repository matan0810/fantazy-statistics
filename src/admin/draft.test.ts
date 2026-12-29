import { describe, expect, it } from 'vitest';
import { seasonDoc } from '../../shared/seasonDoc';
import { league } from '../domain/league';
import { readStored } from '../storage';
import { check, draftOf, newDraft, parseDraft, parseKept, placed, type Draft } from './draft';

/** A new season with these points, by player. */
function draft(points: Record<number, string>, over: Partial<Draft> = {}): Draft {
  const blank = newDraft(league, 'ucl', 2027);
  const rows = placed(blank.rows.map((r) => ({ ...r, points: points[r.player] ?? '' })));
  return { ...blank, rows, ...over };
}
const ranks = (d: Draft) =>
  Object.fromEntries(d.rows.filter((r) => r.rank).map((r) => [r.player, r.rank]));
const change = (d: Draft, player: number, over: object): Draft => ({
  ...d,
  rows: d.rows.map((r) => (r.player === player ? { ...r, ...over } : r)),
});

describe('a season being typed', () => {
  it('comes back as it was, for every season there is', () => {
    for (const { id } of league.seasons) {
      const doc = seasonDoc(league, id);
      if (!doc) throw new Error('No season');
      expect(check(draftOf(league, doc), league, id)).toMatchObject({ season: doc });
    }
  });

  it('gets its places from the points, and leaves out whoever has none', () => {
    const d = draft({ 1: '300', 2: '500', 4: '400' });
    expect(ranks(d)).toEqual({ 2: '1', 4: '2', 1: '3' });
    const checked = check(d, league, null);
    expect(checked).toMatchObject({ season: { results: [{ player: 2 }, { player: 4 }, {}] } });
  });

  it('keeps a tie as it was settled by hand', () => {
    const tied = draft({ 1: '300', 2: '300' });
    expect(ranks(tied)).toEqual({ 1: '1', 2: '2' });
    const settled = change(change(tied, 1, { rank: '2' }), 2, { rank: '1' });
    expect(ranks({ ...settled, rows: placed(settled.rows) })).toEqual({ 2: '1', 1: '2' });
  });

  it.each<[string, Draft, object]>([
    ['a year', draft({ 1: '3' }, { year: '27' }), { problem: 'year' }],
    ['a season that is there', draft({ 1: '3' }, { year: '2026' }), { problem: 'taken' }],
    ['nobody', draft({}), { problem: 'nobody' }],
    ['no points', change(draft({ 1: '3' }), 2, { team: 'א' }), { problem: 'points', player: 2 }],
    ['points of words', draft({ 1: 'הרבה' }), { problem: 'points', player: 1 }],
    [
      'a place twice',
      change(draft({ 1: '3', 2: '2' }), 2, { rank: '1' }),
      { problem: 'rankTwice', player: 2 },
    ],
    ['a place of zero', change(draft({ 1: '3' }), 1, { rank: '0' }), { problem: 'rank' }],
    [
      'places against the points',
      change(change(draft({ 1: '3', 2: '2' }), 1, { rank: '2' }), 2, { rank: '1' }),
      { problem: 'order', player: 1 },
    ],
  ])('says what is wrong: %s', (_, d, problem) => {
    expect(check(d, league, null)).toMatchObject(problem);
  });

  it('needs only the places when the points were lost', () => {
    const d = change(draft({}, { pointsLost: true }), 4, { rank: '1', points: '7' });
    expect(check(d, league, null)).toMatchObject({
      season: { pointsLost: true, results: [{ player: 4, rank: 1, points: null }] },
    });
  });

  it('is kept on the device, and anything else there is refused', () => {
    const d = change(draft({ 1: '3' }), 1, { team: 'FC' });
    expect(parseDraft(JSON.parse(JSON.stringify(d)), league)).toEqual(d);
    for (const bad of [
      null,
      'x',
      {},
      { ...d, competition: 'x' },
      { ...d, rows: 5 },
      { ...d, year: 5 },
    ])
      expect(parseDraft(bad, league)).toBeUndefined();
    expect(parseDraft({ ...d, rows: [{ player: 1, rank: {} }, 7] }, league)?.rows[0]?.points).toBe(
      '',
    );
  });

  it('is kept with the season it was begun from, and is none without it', () => {
    const d = draft({ 1: '3' });
    const kept = (value: object) =>
      readStored(JSON.stringify(value), null, (raw) => parseKept(raw, league) ?? null);
    const base = seasonDoc(league, 1);
    expect(kept({ draft: d, base })).toEqual({ draft: d, base });
    expect(kept({ draft: d, base: null })).toEqual({ draft: d, base: null });
    for (const broken of [{ draft: d }, { draft: d, base: { year: 1 } }, { base: null }])
      expect(kept(broken)).toBeNull();
  });
});
