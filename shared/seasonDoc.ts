import { isCompetition, isObject, parseLeague } from './parse.ts';
import { toRaw } from './leagueDoc.ts';
import type { League, Result, Season } from './types.ts';

/**
 * One season with everything in it: what the admin screen sends, what the server saves, and
 * what the log keeps of a season before and after each change.
 */
export interface SeasonDoc {
  competition: Season['competition'];
  year: number;
  name: string | null;
  pointsLost: boolean;
  results: Omit<Result, 'season'>[];
  /** Paths of screenshots: `/proofs/…`, a file of the site, or `/proof/…`, on the server. */
  proofs: string[];
}

export const LIMITS = { text: 60, player: 20, points: 100_000, results: 40, proofs: 10 };

/** Control characters, and marks that change the direction of what follows them. */
const HIDDEN = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
export const cleanText = (text: string): string => text.replace(HIDDEN, '').trim();

const bad = (what: string): never => {
  throw new Error(`Invalid season: ${what}`);
};

/** Exactly these fields: an unknown one is refused, not ignored. */
function fields(raw: unknown, names: string[], what: string): Record<string, unknown> {
  if (!isObject(raw)) return bad(what);
  const given = Object.keys(raw);
  if (given.length !== names.length || !names.every((n) => given.includes(n))) bad(what);
  return raw;
}

const whole = (v: unknown, min: number, max: number, what: string): number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : bad(what);

const wholeOrNull = (v: unknown, min: number, max: number, what: string) =>
  v === null ? null : whole(v, min, max, what);

function textOrNull(v: unknown, what: string): string | null {
  if (v === null) return null;
  if (typeof v !== 'string' || v.length > LIMITS.text || !v || cleanText(v) !== v) return bad(what);
  return v;
}

function list(v: unknown, max: number, what: string): unknown[] {
  return Array.isArray(v) && v.length <= max ? v : bad(what);
}

/** The order the server keeps results in, so a season has one form however it was entered. */
const inOrder = (a: SeasonDoc['results'][number], b: SeasonDoc['results'][number]) =>
  (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.player - b.player || 0;

/**
 * Checks the season by itself: its shape, lengths and ranges. Whether it fits the league (the
 * players exist, no season twice, points in the order of the places) is `withSeason`'s.
 */
export function parseSeasonDoc(raw: unknown): SeasonDoc {
  const s = fields(
    raw,
    ['competition', 'year', 'name', 'pointsLost', 'results', 'proofs'],
    'fields',
  );
  if (!isCompetition(s.competition)) return bad('competition');
  if (typeof s.pointsLost !== 'boolean') return bad('pointsLost');
  const results = list(s.results, LIMITS.results, 'results').map((r) => {
    const { player, rank, points, team, coach } = fields(
      r,
      ['player', 'rank', 'points', 'team', 'coach'],
      'result fields',
    );
    return {
      player: whole(player, 1, 1_000_000, 'player'),
      rank: wholeOrNull(rank, 1, LIMITS.results, 'rank'),
      points: wholeOrNull(points, 0, LIMITS.points, 'points'),
      team: textOrNull(team, 'team'),
      coach: textOrNull(coach, 'coach'),
    };
  });
  return {
    competition: s.competition,
    year: whole(s.year, 2000, 2100, 'year'),
    name: textOrNull(s.name, 'name'),
    pointsLost: s.pointsLost,
    results: results.sort(inOrder),
    proofs: list(s.proofs, LIMITS.proofs, 'proofs').map((p) =>
      typeof p === 'string' ? p : bad('proof'),
    ),
  };
}

/** A season of the league, or null when it has none by this id. */
export function seasonDoc(league: League, id: number): SeasonDoc | null {
  const season = league.seasons.find((s) => s.id === id);
  if (!season) return null;
  return {
    competition: season.competition,
    year: season.year,
    name: season.name ?? null,
    pointsLost: season.pointsLost,
    results: league.results
      .filter((r) => r.season === id)
      .map(({ player, rank, points, team, coach }) => ({ player, rank, points, team, coach }))
      .sort(inOrder),
    proofs: [...(league.proofs.get(id) ?? [])],
  };
}

export const sameSeason = (a: SeasonDoc | null, b: SeasonDoc | null): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * The league with this season put in, in place of the one with its id, or taken out (null).
 * Throws when the whole would not be a valid league.
 */
export function withSeason(league: League, id: number, doc: SeasonDoc | null): League {
  const proofs = new Map([...league.proofs].filter(([season]) => season !== id));
  const next: League = {
    players: league.players,
    seasons: league.seasons.filter((s) => s.id !== id),
    results: league.results.filter((r) => r.season !== id),
    proofs,
  };
  if (doc) {
    const { competition, year, name, pointsLost } = doc;
    next.seasons.push({ id, competition, year, ...(name === null ? {} : { name }), pointsLost });
    next.results.push(...doc.results.map((r) => ({ season: id, ...r })));
    if (doc.proofs.length) proofs.set(id, doc.proofs);
  }
  return parseLeague(toRaw(next));
}
