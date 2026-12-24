import { INVITE_MS } from '../../shared/medals';
import { SIGN_IN_MS } from './auth';
import { CODE_MS } from './session';
import type { Sql } from './sql';

const DAY_MS = 24 * 60 * 60 * 1000;
export const IDLE_ACCOUNT_MS = 730 * DAY_MS;
export const LOG_MS = 365 * DAY_MS;
export const LOG_ROWS = 1000;

/**
 * Deletes what has had its time, on the Worker's schedule (`wrangler.jsonc`), so nothing waits
 * for a request: sign-ins under way, codes, links to join, sessions, counters, accounts nobody used, the old
 * end of the log, and pictures that no season and no change in the log holds.
 */
export async function cleanUp(sql: Sql, now: number = Date.now()): Promise<void> {
  await sql.batch([
    sql.prepare('DELETE FROM sign_ins WHERE created_at < ?1').bind(now - SIGN_IN_MS),
    sql.prepare('DELETE FROM sign_in_codes WHERE created_at < ?1').bind(now - CODE_MS),
    sql.prepare('DELETE FROM invites WHERE created_at < ?1').bind(now - INVITE_MS),
    sql.prepare('DELETE FROM group_invite WHERE created_at < ?1').bind(now - INVITE_MS),
    sql.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    sql.prepare('DELETE FROM counters WHERE until < ?1').bind(now),
    // The code in the log is the start of the account's id, with dashes (shared/account.ts).
    sql
      .prepare(
        `UPDATE changes SET by_code = NULL WHERE replace(by_code, '-', '') IN
           (SELECT substr(id, 1, 12) FROM users WHERE last_seen_at < ?1)`,
      )
      .bind(now - IDLE_ACCOUNT_MS),
    sql.prepare('DELETE FROM users WHERE last_seen_at < ?1').bind(now - IDLE_ACCOUNT_MS),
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
