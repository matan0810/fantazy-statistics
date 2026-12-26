import { isObject } from './parse.ts';

/**
 * What the site counts of its use: how many devices opened it on a day, and how many of them signed
 * in. A device tells each once a day and nothing that says which device it is, so the server holds
 * sums alone. The same checks run on both ends.
 */
export const USES = ['visit', 'account'] as const;
export type Use = (typeof USES)[number];
export const isUse = (value: unknown): value is Use => USES.some((use) => use === value);

/** The day a use belongs to, the same on the device and on the server. */
export const dayOfUse = (now: number): string => new Date(now).toISOString().slice(0, 10);

export const USE_BODY_MAX = 1024;
/**
 * Calls from one internet address an hour, and from everyone a day, which keeps the free plan's
 * daily writes for what matters.
 */
export const USES_PER_HOUR = 300;
export const USES_PER_DAY = 10_000;
/** A day's sums are kept this long, so a season can be set beside last year's. */
export const USE_KEEP_DAYS = 400;

/** What a request's body counts, each once, or undefined for anything else. */
export function parseUses(raw: unknown): Use[] | undefined {
  if (!isObject(raw) || Object.keys(raw).length !== 1 || !Array.isArray(raw.uses)) return undefined;
  const { uses } = raw;
  if (!uses.length || uses.length > USES.length || !uses.every(isUse)) return undefined;
  return [...new Set(uses)];
}

export const WEEK_DAYS = 7;
export const MONTH_DAYS = 30;
/** Devices, each once a day, over the last days. */
export interface UseSums {
  week: number;
  month: number;
}

/** The sums of each use in the Worker's answer to an admin; throws on anything else. */
export function parseUseSums(raw: unknown): Record<Use, UseSums> {
  const sums = (use: Use): UseSums => {
    const of = isObject(raw) ? raw[use] : undefined;
    if (isObject(of) && typeof of.week === 'number' && typeof of.month === 'number')
      return { week: of.week, month: of.month };
    throw new Error('Invalid sums of use');
  };
  return { visit: sums('visit'), account: sums('account') };
}
