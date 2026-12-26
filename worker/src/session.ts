import { accountCode, DEVICE_SECRET, TOKEN } from '../../shared/account';
import { CONFIRM_MS } from '../../shared/lock';
import { sha256 } from '../../shared/hash';
import { isObject } from '../../shared/parse';
import type { Env } from './env';
import { HttpError, json, noContent, readJson } from './http';
import { hasPepper, keyed } from './pepper';
import { address, hit } from './rate';
import { first, int, text } from './sql';
import { newToken } from './tokens';

// A session: begun with the one-time code of a finished sign-in, named by a Bearer token on
// every call (never a cookie, so no other site can use it), ended on request.

/** How long a finished sign-in's code may be traded for the session. */
export const CODE_MS = 2 * 60 * 1000;
const SESSION_MS = 365 * 24 * 60 * 60 * 1000;

/** Makes or finds the account, and the code that opens one session for it, on one device. */
export async function giveCode(
  env: Env,
  user: string,
  device: string,
  now: number,
): Promise<string> {
  const code = newToken();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO users (id, created_at, last_seen_at) VALUES (?1, ?2, ?2)
       ON CONFLICT (id) DO UPDATE SET last_seen_at = ?2`,
    ).bind(user, now),
    env.DB.prepare(
      'INSERT INTO sign_in_codes (code_hash, user, device, created_at) VALUES (?1, ?2, ?3, ?4)',
    ).bind(await keyed(env, code), user, device, now),
  ]);
  return code;
}

/** POST /auth/session {code, secret}: the session's token, for the browser that began the sign-in alone. */
export async function startSession(request: Request, env: Env): Promise<Response> {
  await hit(env, 'session', address(request), 60, 60 * 60);
  const body = await readJson(request, 1000);
  const { code, secret } = isObject(body) ? body : {};
  if (typeof code !== 'string' || !TOKEN.test(code)) throw new HttpError(400, 'Invalid code');
  if (typeof secret !== 'string' || !DEVICE_SECRET.test(secret))
    throw new HttpError(400, 'Invalid code');
  const now = Date.now();
  const row = await first(
    env.DB.prepare(
      'DELETE FROM sign_in_codes WHERE code_hash = ?1 AND created_at >= ?2 AND device = ?3 RETURNING user',
    ).bind(await keyed(env, code), now - CODE_MS, await sha256(secret)),
  );
  if (!row) throw new HttpError(401, 'The code was used, has expired or is of another browser');
  const token = newToken();
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user, expires_at, confirmed_until) VALUES (?1, ?2, ?3, ?4)',
  )
    .bind(await keyed(env, token), text(row, 'user'), now + SESSION_MS, now + CONFIRM_MS)
    .run();
  return json({ token });
}

const bearer = (request: Request): string | undefined => {
  const token = /^Bearer (.+)$/.exec(request.headers.get('Authorization') ?? '')?.[1];
  return token && TOKEN.test(token) ? token : undefined;
};

/** The user a request's session names, marked as seen now; a 401 without a valid one. */
export async function userOf(request: Request, env: Env): Promise<string> {
  const token = bearer(request);
  const row =
    token && hasPepper(env)
      ? await first(
          env.DB.prepare(
            `UPDATE users SET last_seen_at = ?2 WHERE id = (
               SELECT user FROM sessions WHERE token_hash = ?1 AND expires_at > ?2
             ) RETURNING id`,
          ).bind(await keyed(env, token), Date.now()),
        )
      : undefined;
  if (!row) throw new HttpError(401, 'Not signed in');
  return text(row, 'id');
}

/** DELETE /auth/session: this session ends; the account stays. */
export async function signOut(request: Request, env: Env): Promise<Response> {
  const token = bearer(request);
  if (token && hasPepper(env))
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1')
      .bind(await keyed(env, token))
      .run();
  return noContent();
}

/** The codes in `ADMIN_USERS`, without dashes: how the admins' ids begin. */
export const adminCodes = (env: Env): string[] =>
  (env.ADMIN_USERS ?? '').split(',').map((code) => code.toLowerCase().replace(/[\s-]/g, ''));

/** Whether `ADMIN_USERS` names this account by its code. */
export const isAdmin = (env: Env, user: string) =>
  adminCodes(env).includes(accountCode(user).replaceAll('-', ''));

/** The admin making a request: every admin address asks this before anything else. */
export async function adminOf(request: Request, env: Env): Promise<string> {
  const user = await userOf(request, env);
  if (!isAdmin(env, user)) throw new HttpError(403, 'Not allowed');
  await hit(env, 'admin', user, 60, 60);
  return user;
}

/**
 * Whoever may manage the players: an admin, or a player the admin named (people.ts). Every
 * address of theirs asks this before anything else.
 */
export async function managerOf(
  request: Request,
  env: Env,
): Promise<{ user: string; admin: boolean }> {
  const user = await userOf(request, env);
  const admin = isAdmin(env, user);
  if (!admin && !(await memberOf(env, user))?.manager) throw new HttpError(403, 'Not allowed');
  await hit(env, 'admin', user, 60, 60);
  return { user, admin };
}

/**
 * Until when this session may make one correction to a locked season: a few minutes from its
 * sign-in with Google, so an old session, or a stolen one, cannot. Null when it may not.
 */
export async function confirmedUntil(request: Request, env: Env): Promise<number | null> {
  const row = await first(
    env.DB.prepare(
      'SELECT confirmed_until FROM sessions WHERE token_hash = ?1 AND confirmed_until > ?2',
    ).bind(await keyed(env, bearer(request) ?? ''), Date.now()),
  );
  return row ? int(row, 'confirmed_until') : null;
}

export const spendConfirmation = async (request: Request, env: Env) =>
  env.DB.prepare('UPDATE sessions SET confirmed_until = 0 WHERE token_hash = ?1').bind(
    await keyed(env, bearer(request) ?? ''),
  );

/** The player an account is connected to, if any (people.ts), and whether they manage the others. */
export async function memberOf(
  env: Env,
  user: string,
): Promise<{ player: number; manager: boolean } | null> {
  const row = await first(
    env.DB.prepare('SELECT player_id, manager FROM members WHERE user = ?1').bind(user),
  );
  return row ? { player: int(row, 'player_id'), manager: int(row, 'manager') === 1 } : null;
}

/** GET /me: the account's code, which an admin gives the owner, whether it is one already, which player it is and whether they manage the players. */
export async function me(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  const member = await memberOf(env, user);
  return json({
    code: accountCode(user),
    admin: isAdmin(env, user),
    player: member?.player ?? null,
    manager: member?.manager ?? false,
  });
}

/** DELETE /me: the account and its sessions; what it changed stays in the log, with no one's code. */
export async function deleteMe(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await env.DB.batch(forget(env, user));
  return noContent();
}

const forget = (env: Env, user: string) => [
  env.DB.prepare('UPDATE changes SET by_code = NULL WHERE by_code = ?1').bind(accountCode(user)),
  env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(user),
];
