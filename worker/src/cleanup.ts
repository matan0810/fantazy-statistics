import { IDLE_YEARS } from '../../shared/account';
import { DEVICE_ERROR_DAYS } from '../../shared/errorReport';
import { dayOfUse, USE_KEEP_DAYS } from '../../shared/usage';
import { ERROR_DAYS } from '../../shared/site';
import { INVITE_MS } from '../../shared/medals';
import { SIGN_IN_MS } from './auth';
import type { Env } from './env';
import { adminCodes, CODE_MS } from './session';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Leap years are not cut short. */
export const IDLE_ACCOUNT_MS = IDLE_YEARS * 365.25 * DAY_MS;
/** The daily check asks for yesterday's alone. */
export const REFUSAL_DAYS = 30;
export const LOG_MS = 365 * DAY_MS;
export const LOG_ROWS = 1000;

/** Unused for too long, and not an admin's: before ?1, and a code that is not in the JSON list ?2. */
const IDLE = 'last_seen_at < ?1 AND substr(id, 1, 12) NOT IN (SELECT value FROM json_each(?2))';

/**
 * Deletes what has had its time, on the Worker's schedule (`wrangler.jsonc`), so nothing waits
 * for a request: sign-ins under way, codes, links to join, sessions, counters, a message to everyone
 * whose time is over, failures not seen for long, errors of devices, old days' sums of use and of refusals, accounts nobody used but an admin's, the old end of the log, and pictures that no season and no change in the log holds.
 */
export async function cleanUp(env: Env, now: number = Date.now()): Promise<void> {
  const sql = env.DB;
  const idle = [now - IDLE_ACCOUNT_MS, JSON.stringify(adminCodes(env))] as const;
  await sql.batch([
    sql.prepare('DELETE FROM sign_ins WHERE created_at < ?1').bind(now - SIGN_IN_MS),
    sql.prepare('DELETE FROM sign_in_codes WHERE created_at < ?1').bind(now - CODE_MS),
    sql.prepare('DELETE FROM invites WHERE created_at < ?1').bind(now - INVITE_MS),
    sql.prepare('DELETE FROM group_invite WHERE created_at < ?1').bind(now - INVITE_MS),
    sql.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    sql.prepare('DELETE FROM counters WHERE until < ?1').bind(now),
    sql.prepare('DELETE FROM site_state WHERE until < ?1').bind(now),
    sql.prepare('DELETE FROM server_errors WHERE last_at < ?1').bind(now - ERROR_DAYS * DAY_MS),
    sql
      .prepare('DELETE FROM device_errors WHERE first_at < ?1')
      .bind(now - DEVICE_ERROR_DAYS * DAY_MS),
    sql.prepare('DELETE FROM uses WHERE day < ?1').bind(dayOfUse(now - USE_KEEP_DAYS * DAY_MS)),
    sql.prepare('DELETE FROM refusals WHERE day < ?1').bind(dayOfUse(now - REFUSAL_DAYS * DAY_MS)),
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
      .bind(now - DAY_MS),
  ]);
}
