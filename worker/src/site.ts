import { accountCode } from '../../shared/account';
import {
  ERRORS_SHOWN,
  isMessageDays,
  parseMessage,
  type SiteAct,
  type SiteOverview,
} from '../../shared/site';
import { deviceErrors, sumsOfUse } from './devices';
import type { Env } from './env';
import { fieldsOf, HttpError, json } from './http';
import { limitReads } from './league';
import { adminOf } from './session';
import { all, asRow, first, int, intOrNull, text, type Sql, type Statement } from './sql';

/** The site as a whole: what an admin says to everyone, its numbers and health, and stopping sign-in. */

const DAY_MS = 24 * 60 * 60 * 1000;

async function messageNow(sql: Sql) {
  const row = await first(
    sql
      .prepare("SELECT body, until FROM site_state WHERE key = 'message' AND until > ?1")
      .bind(Date.now()),
  );
  const message = row ? parseMessage(JSON.parse(text(row, 'body'))) : null;
  return row && message ? { ...message, until: intOrNull(row, 'until') ?? 0 } : null;
}

/** Whether signing in is stopped, for all but the admins (auth.ts). */
export const isPaused = async (sql: Sql): Promise<boolean> =>
  (await first(sql.prepare("SELECT key FROM site_state WHERE key = 'pause'"))) !== undefined;

/** GET /site: what everyone is told, signed in or not. */
export async function getSite(request: Request, env: Env): Promise<Response> {
  await limitReads(request, env);
  const now = await messageNow(env.DB);
  return json({ message: now && { he: now.he, en: now.en } });
}

async function overview(env: Env): Promise<Response> {
  const [message, paused, totals, errors, onDevices, uses] = await Promise.all([
    messageNow(env.DB),
    isPaused(env.DB),
    env.DB.prepare(
      `SELECT (SELECT count(*) FROM users) AS accounts,
              (SELECT count(*) FROM members) AS connected`,
    ).all(),
    all(
      env.DB.prepare(
        'SELECT path, kind, count, last_at FROM server_errors ORDER BY last_at DESC LIMIT ?1',
      ).bind(ERRORS_SHOWN),
    ),
    deviceErrors(env),
    sumsOfUse(env),
  ]);
  const counted = asRow(totals.results[0]) ?? {};
  // D1 says how big the database is with every answer.
  const bytes = asRow(totals.meta)?.size_after;
  return json({
    message,
    paused,
    accounts: int(counted, 'accounts'),
    connected: int(counted, 'connected'),
    bytes: typeof bytes === 'number' ? bytes : null,
    version: env.VERSION ?? null,
    deployedAt: Number(env.DEPLOYED_AT) || null,
    errors: errors.map((row) => ({
      path: text(row, 'path'),
      kind: text(row, 'kind'),
      count: int(row, 'count'),
      lastAt: int(row, 'last_at'),
    })),
    deviceErrors: onDevices,
    uses,
  } satisfies SiteOverview);
}

/** Its line in the log: that it was done, by whom and when; a message's words are not kept. */
const logged = (env: Env, user: string, act: SiteAct): Statement =>
  env.DB.prepare('INSERT INTO changes (at, by_code, season_id, site) VALUES (?1, ?2, 0, ?3)').bind(
    Date.now(),
    accountCode(user),
    act,
  );

/** GET /admin/site */
export async function readSite(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  return overview(env);
}

const put = (env: Env, key: 'message' | 'pause', body: unknown, until: number | null) =>
  env.DB.prepare(
    `INSERT INTO site_state (key, body, until) VALUES (?1, ?2, ?3)
     ON CONFLICT (key) DO UPDATE SET body = excluded.body, until = excluded.until`,
  ).bind(key, JSON.stringify(body), until);
const clear = (env: Env, key: 'message' | 'pause') =>
  env.DB.prepare('DELETE FROM site_state WHERE key = ?1').bind(key);

/** POST /admin/message {he, en, days}: one line at the top of the site, for that long. */
export async function setMessage(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  const { he, en, days } = await fieldsOf(request, ['he', 'en', 'days']);
  const message = parseMessage({ he, en });
  if (!message || !isMessageDays(days)) throw new HttpError(400, 'Invalid message');
  await env.DB.batch([
    put(env, 'message', message, Date.now() + days * DAY_MS),
    logged(env, user, 'message'),
  ]);
  return overview(env);
}

/** DELETE /admin/message */
export async function clearMessage(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  if (await messageNow(env.DB))
    await env.DB.batch([clear(env, 'message'), logged(env, user, 'message-down')]);
  return overview(env);
}

/** POST /admin/pause {paused}: stops signing in for all but the admins, or allows it again. */
export async function setPause(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  const { paused } = await fieldsOf(request, ['paused']);
  if (typeof paused !== 'boolean') throw new HttpError(400, 'Invalid request');
  if (paused !== (await isPaused(env.DB)))
    await env.DB.batch([
      paused ? put(env, 'pause', true, null) : clear(env, 'pause'),
      logged(env, user, paused ? 'stop' : 'resume'),
    ]);
  return overview(env);
}

/** DELETE /admin/errors/<id>: an error of devices dealt with. Met again, it comes back. */
export async function settleError(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  const id = /\/(\d{1,15})$/.exec(new URL(request.url).pathname)?.[1];
  const found =
    id !== undefined &&
    (await first(env.DB.prepare('SELECT id FROM device_errors WHERE id = ?1').bind(Number(id))));
  if (!found) throw new HttpError(404, 'Not found');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM device_errors WHERE id = ?1').bind(Number(id)),
    logged(env, user, 'error-done'),
  ]);
  return overview(env);
}
