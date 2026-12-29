import { IDLE_YEARS } from '../../shared/account';
import { DEVICE_ERROR_DAYS } from '../../shared/errorReport';
import { INVITE_MS } from '../../shared/medals';
import { ERROR_DAYS } from '../../shared/site';
import { DAY_MS } from '../../shared/time';
import { dayOfUse, USE_KEEP_DAYS } from '../../shared/usage';
import { SIGN_IN_MS } from './auth';
import type { Env } from './env';
import { adminCodes, CODE_MS } from './session';

/** Leap years are not cut short. */
export const IDLE_ACCOUNT_MS = IDLE_YEARS * 365.25 * DAY_MS;
/** The daily check asks for yesterday's alone. */
export const REFUSAL_DAYS = 30;
export const LOG_MS = 365 * DAY_MS;
export const LOG_ROWS = 1000;

/** Unused for too long, and not an admin's: before ?1, and a code that is not in the JSON list ?2. */
const IDLE = 'last_seen_at < ?1 AND substr(id, 1, 12) NOT IN (SELECT value FROM json_each(?2))';

/**
 * Deletes what has had its time, on the Worker's schedule (`wrangler.jsonc`), so nothing waits for
 * a request: first what one column dates, then accounts nobody used but an admin's, the old end of
 * the log, and pictures that no season and no change in the log holds.
 */
export async function cleanUp(env: Env, now: number = Date.now()): Promise<void> {
  const sql = env.DB;
  const daysAgo = (days: number) => now - days * DAY_MS;
  /** What is before the third of each is over. A null is never before anything. */
  const over: [table: string, column: string, before: number | string][] = [
    ['sign_ins', 'created_at', now - SIGN_IN_MS],
    ['sign_in_codes', 'created_at', now - CODE_MS],
    ['invites', 'created_at', now - INVITE_MS],
    ['group_invite', 'created_at', now - INVITE_MS],
    ['sessions', 'expires_at', now],
    ['counters', 'until', now],
    // A message to everyone; signing in stays stopped until an admin allows it.
    ['site_state', 'until', now],
    ['server_errors', 'last_at', daysAgo(ERROR_DAYS)],
    ['device_errors', 'first_at', daysAgo(DEVICE_ERROR_DAYS)],
    ['uses', 'day', dayOfUse(daysAgo(USE_KEEP_DAYS))],
    ['refusals', 'day', dayOfUse(daysAgo(REFUSAL_DAYS))],
  ];
  const idle = [now - IDLE_ACCOUNT_MS, JSON.stringify(adminCodes(env))] as const;
  await sql.batch([
    ...over.map(([table, column, before]) =>
      sql.prepare(`DELETE FROM ${table} WHERE ${column} < ?1`).bind(before),
    ),
    // The code in the log is the start of the account's id, with dashes (shared/account.ts).
    sql
      .prepare(
        `UPDATE changes SET by_code = NULL WHERE replace(by_code, '-', '') IN
           (SELECT substr(id, 1, 12) FROM users WHERE ${IDLE})`,
      )
      .bind(...idle),
    sql.prepare(`DELETE FROM users WHERE ${IDLE}`).bind(...idle),
    sql
      .prepare(
        'DELETE FROM changes WHERE at < ?1 OR id <= (SELECT coalesce(max(id), 0) FROM changes) - ?2',
      )
      .bind(now - LOG_MS, LOG_ROWS),
    // A day's grace: a picture is sent before the season that will hold it is published.
    sql
      .prepare(
        `DELETE FROM pictures WHERE created_at < ?1
           AND path NOT IN (SELECT path FROM proofs)
           AND NOT EXISTS (SELECT 1 FROM changes
             WHERE instr(coalesce(before, '') || coalesce(after, ''), pictures.path))`,
      )
      .bind(daysAgo(1)),
  ]);
}
