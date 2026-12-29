import { ERRORS_SHOWN, isMessageDays, parseMessage, type SiteOverview } from '../../shared/site';
import { DAY_MS } from '../../shared/time';
import { deviceErrors, sumsOfUse } from './devices';
import type { Env } from './env';
import { fieldsOf, HttpError, json } from './http';
import { address, limited } from './rate';
import { logged } from './log';
import { adminOf } from './session';
import { all, asRow, first, int, intOrNull, text, type Sql } from './sql';

/** The site as a whole: what an admin says to everyone, its numbers and health, and stopping sign-in. */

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
  await limited(env, 'READ_LIMITER', address(request));
  const now = await messageNow(env.DB);
  return json({ message: now && { he: now.he, en: now.en } });
}

/** How the site stands now: the answer to an admin's question, and to every change they make. */
async function siteNow(env: Env): Promise<Response> {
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

/** GET /admin/site */
export async function readSite(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  return siteNow(env);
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
  await adminOf(request, env);
  const { he, en, days } = await fieldsOf(request, ['he', 'en', 'days']);
  const message = parseMessage({ he, en });
  if (!message || !isMessageDays(days)) throw new HttpError(400, 'Invalid message');
  await env.DB.batch([
    put(env, 'message', message, Date.now() + days * DAY_MS),
    logged(env, 'message'),
  ]);
  return siteNow(env);
}

/** DELETE /admin/message */
export async function clearMessage(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  if (await messageNow(env.DB))
    await env.DB.batch([clear(env, 'message'), logged(env, 'message-down')]);
  return siteNow(env);
}

/** POST /admin/pause {paused}: stops signing in for all but the admins, or allows it again. */
export async function setPause(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const { paused } = await fieldsOf(request, ['paused']);
  if (typeof paused !== 'boolean') throw new HttpError(400, 'Invalid request');
  if (paused !== (await isPaused(env.DB)))
    await env.DB.batch([
      paused ? put(env, 'pause', true, null) : clear(env, 'pause'),
      logged(env, paused ? 'stop' : 'resume'),
    ]);
  return siteNow(env);
}

/** DELETE /admin/errors/<id>: an error of devices dealt with. Met again, it comes back. */
export async function settleError(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const id = /\/(\d{1,15})$/.exec(new URL(request.url).pathname)?.[1];
  const found =
    id !== undefined &&
    (await first(env.DB.prepare('SELECT id FROM device_errors WHERE id = ?1').bind(Number(id))));
  if (!found) throw new HttpError(404, 'Not found');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM device_errors WHERE id = ?1').bind(Number(id)),
    logged(env, 'error-done'),
  ]);
  return siteNow(env);
}
