import { isCompetition, isObject } from '../../shared/parse';
import {
  cleanText,
  LIMITS,
  parseSeasonDoc,
  withSeason,
  type SeasonDoc,
} from '../../shared/seasonDoc';
import type { CompetitionId, League } from '../../shared/types';

/** A season as it is being typed: every field is the text in its box. */
export interface DraftRow {
  player: number;
  rank: string;
  points: string;
  team: string;
  coach: string;
}

export interface Draft {
  competition: CompetitionId;
  year: string;
  name: string;
  pointsLost: boolean;
  /** Every player of the league, in its order; a row with nothing in it did not play. */
  rows: DraftRow[];
  proofs: string[];
}

export const newDraft = (league: League, competition: CompetitionId, year: number): Draft => ({
  competition,
  year: String(year),
  name: '',
  pointsLost: false,
  rows: league.players.map((p) => ({ player: p.id, rank: '', points: '', team: '', coach: '' })),
  proofs: [],
});

const typed = (value: number | null) => (value === null ? '' : String(value));

export function draftOf(league: League, doc: SeasonDoc): Draft {
  const blank = newDraft(league, doc.competition, doc.year);
  return {
    ...blank,
    name: doc.name ?? '',
    pointsLost: doc.pointsLost,
    proofs: doc.proofs,
    rows: blank.rows.map((row) => {
      const result = doc.results.find((r) => r.player === row.player);
      if (!result) return row;
      const { rank, points, team, coach } = result;
      return {
        player: row.player,
        rank: typed(rank),
        points: typed(points),
        team: team ?? '',
        coach: coach ?? '',
      };
    }),
  };
}

export const played = (row: DraftRow): boolean =>
  [row.rank, row.points, row.team, row.coach].some((text) => cleanText(text) !== '');

/** A whole number as typed, or null when the box holds nothing or anything else. */
const numberIn = (text: string) => (/^\d{1,6}$/.test(text.trim()) ? Number(text) : null);

/**
 * The places by the points, for whoever has points. Players level on points keep the order
 * their places had, so a tie settled by hand stays settled.
 */
export function placed(rows: DraftRow[]): DraftRow[] {
  const order = rows
    .map((row, i) => ({ i, points: numberIn(row.points), rank: numberIn(row.rank) ?? Infinity }))
    .filter((r) => r.points !== null)
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0) || (a.rank === b.rank ? 0 : a.rank - b.rank))
    .map((r) => r.i);
  return rows.map((row, i) => {
    const place = order.indexOf(i);
    return { ...row, rank: place < 0 ? '' : String(place + 1) };
  });
}

export type Problem =
  'year' | 'taken' | 'nobody' | 'points' | 'rank' | 'rankTwice' | 'order' | 'invalid';

interface Wrong {
  problem: Problem;
  /** Whose line it is in, when it is in one. */
  player?: number;
}

/** What is wrong with the lines themselves: every figure that has to be there, and each place once. */
function wrongInRows(rows: DraftRow[], pointsLost: boolean): Wrong | undefined {
  const ranks = new Set<number>();
  for (const { player, points, rank } of rows) {
    const value = numberIn(points);
    if (!pointsLost && (value === null || value > LIMITS.points))
      return { problem: 'points', player };
    if (!rank.trim()) continue;
    const place = numberIn(rank);
    if (!place || place > LIMITS.results) return { problem: 'rank', player };
    if (ranks.has(place)) return { problem: 'rankTwice', player };
    ranks.add(place);
  }
  return undefined;
}

/** Whoever stands below someone with fewer points. */
function wrongOrder(rows: DraftRow[]): Wrong | undefined {
  const byRank = rows
    .filter((row) => row.rank.trim())
    .sort((a, b) => Number(a.rank) - Number(b.rank));
  const low = byRank.find((row, i) => {
    const above = byRank[i - 1];
    return above !== undefined && Number(above.points) < Number(row.points);
  });
  return low && { problem: 'order', player: low.player };
}

/** The first thing that is wrong with a season as typed, in the order of the form. */
function wrongIn(draft: Draft, league: League, id: number | null): Wrong | undefined {
  const { competition, pointsLost } = draft;
  const year = numberIn(draft.year) ?? 0;
  if (year < 2000 || year > 2100) return { problem: 'year' };
  if (league.seasons.some((s) => s.competition === competition && s.year === year && s.id !== id))
    return { problem: 'taken' };
  const rows = draft.rows.filter(played);
  if (!rows.length) return { problem: 'nobody' };
  return wrongInRows(rows, pointsLost) ?? (pointsLost ? undefined : wrongOrder(rows));
}

/** The season as typed, with the league that has it; or the first thing that is wrong with it. */
export function check(
  draft: Draft,
  league: League,
  id: number | null,
): { season: SeasonDoc; league: League } | Wrong {
  const wrong = wrongIn(draft, league, id);
  if (wrong) return wrong;
  try {
    const season = parseSeasonDoc({
      competition: draft.competition,
      year: numberIn(draft.year),
      name: cleanText(draft.name) || null,
      pointsLost: draft.pointsLost,
      results: draft.rows.filter(played).map((r) => ({
        player: r.player,
        rank: numberIn(r.rank),
        points: draft.pointsLost ? null : numberIn(r.points),
        team: cleanText(r.team) || null,
        coach: cleanText(r.coach) || null,
      })),
      proofs: draft.proofs,
    });
    // An id of its own, for the preview alone: the server gives the real one.
    const at = id ?? Math.max(...league.seasons.map((s) => s.id)) + 1;
    return { season, league: withSeason(league, at, season) };
  } catch {
    return { problem: 'invalid' };
  }
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= 200;

/** A draft saved on the device, checked like anything stored; undefined when it is not one. */
export function parseDraft(raw: unknown, league: League): Draft | undefined {
  if (!isObject(raw) || !isCompetition(raw.competition)) return undefined;
  const { competition, year, name, rows, proofs } = raw;
  if (!isText(year) || !isText(name) || !Array.isArray(rows) || !Array.isArray(proofs))
    return undefined;
  const saved = rows.flatMap((r: unknown): DraftRow[] => {
    if (!isObject(r) || typeof r.player !== 'number') return [];
    const { player, rank, points, team, coach } = r;
    return isText(rank) && isText(points) && isText(team) && isText(coach)
      ? [{ player, rank, points, team, coach }]
      : [];
  });
  const blank = newDraft(league, competition, 2000);
  return {
    competition,
    year,
    name,
    pointsLost: raw.pointsLost === true,
    rows: blank.rows.map((row) => saved.find((r) => r.player === row.player) ?? row),
    proofs: proofs.filter(isText),
  };
}

/** A draft as the device keeps it: with the season it was begun from, null for a new one. */
export interface KeptDraft {
  draft: Draft;
  base: SeasonDoc | null;
}

/** What the device kept, or undefined when it is no draft of a season. */
export function parseKept(raw: unknown, league: League): KeptDraft | undefined {
  const draft = isObject(raw) ? parseDraft(raw.draft, league) : undefined;
  if (!isObject(raw) || !draft) return undefined;
  return { draft, base: raw.base === null ? null : parseSeasonDoc(raw.base) };
}
