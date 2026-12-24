import { LIMITS, cleanText, type SeasonDoc } from './seasonDoc.ts';

/** All that can be corrected in a season of the past: one of these, of one player, at a time. */
export const CORRECTABLE = ['points', 'team', 'coach'] as const;
export type Correctable = (typeof CORRECTABLE)[number];

export interface Correction {
  player: number;
  field: Correctable;
  /** What is there now: a correction made over anything else is refused. */
  from: string | number;
  to: string | number;
}

export const isCorrectable = (v: unknown): v is Correctable => CORRECTABLE.some((f) => f === v);

const fits = (field: Correctable, value: unknown): value is string | number =>
  field === 'points'
    ? typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= LIMITS.points
    : typeof value === 'string' &&
      value !== '' &&
      value.length <= LIMITS.text &&
      cleanText(value) === value;

/**
 * The season with one value corrected, or undefined when that is not something to correct: only
 * a value on record is, never one that was lost. New points move the places; players level on
 * points keep the order they had.
 */
export function corrected(doc: SeasonDoc, fix: Correction): SeasonDoc | undefined {
  const { player, field, from, to } = fix;
  const now = doc.results.find((r) => r.player === player)?.[field] ?? null;
  if (now === null || now !== from || to === from || !fits(field, to)) return undefined;
  const results = doc.results.map((r) => (r.player === player ? { ...r, [field]: to } : r));
  if (field !== 'points') return { ...doc, results };
  // A season with a place or a result missing has no order to work out.
  if (results.some((r) => r.points === null || r.rank === null)) return undefined;
  results.sort((a, b) => (b.points ?? 0) - (a.points ?? 0) || (a.rank ?? 0) - (b.rank ?? 0));
  return { ...doc, results: results.map((r, i) => ({ ...r, rank: i + 1 })) };
}

export interface Difference {
  player: number;
  field: Correctable | 'rank';
  from: string | number | null;
  to: string | number | null;
}

/** What is not the same between two forms of a season, for whoever played in both. */
export function differences(before: SeasonDoc, after: SeasonDoc): Difference[] {
  return after.results.flatMap((now) => {
    const was = before.results.find((r) => r.player === now.player);
    if (!was) return [];
    return ([...CORRECTABLE, 'rank'] as const).flatMap((field) =>
      was[field] === now[field]
        ? []
        : [{ player: now.player, field, from: was[field], to: now[field] }],
    );
  });
}
