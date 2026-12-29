import { TOKEN } from '../../shared/account';
import { INVITE_MS } from '../../shared/medals';
import type { Env } from './env';
import { fieldsOf, HttpError, json, noContent } from './http';
import { logged } from './log';
import { keyed } from './pepper';
import { known, taken } from './players';
import { limited } from './rate';
import { adminOf, isAdmin, managerOf, memberOf, userOf } from './session';
import { all, first, int, text, type Statement } from './sql';
import { newToken } from './tokens';

// Which account is which player. A link connects them: a personal one, to one player, once; or the
// group's, to any player nobody is connected to. Whoever opens it signs in and says it is them.
// The admin alone names managers, who may do what is here and in players.ts, and no more.

const groupHash = (env: Env, code: string) => keyed(env, `group:${code}`);
const inviteHash = (env: Env, code: string) => keyed(env, `invite:${code}`);

/** POST /admin/invite {player}: the code of a personal link, in place of the one before it. */
export async function invite(request: Request, env: Env): Promise<Response> {
  await managerOf(request, env);
  const player = await known(env, (await fieldsOf(request, ['player'])).player);
  const member = env.DB.prepare('SELECT user FROM members WHERE player_id = ?1').bind(player);
  if (await first(member)) throw taken();
  const code = newToken();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO invites (player_id, code_hash, created_at) VALUES (?1, ?2, ?3)
       ON CONFLICT (player_id) DO UPDATE SET code_hash = ?2, created_at = ?3`,
    ).bind(player, await inviteHash(env, code), Date.now()),
    logged(env, 'invite'),
  ]);
  return json({ code });
}

/** POST /admin/group {}: the code of the group's link, in place of the one before it. */
export async function inviteGroup(request: Request, env: Env): Promise<Response> {
  await managerOf(request, env);
  await fieldsOf(request, []);
  const code = newToken();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO group_invite (id, code_hash, created_at) VALUES (1, ?1, ?2)
       ON CONFLICT (id) DO UPDATE SET code_hash = ?1, created_at = ?2`,
    ).bind(await groupHash(env, code), Date.now()),
    logged(env, 'group'),
  ]);
  return json({ code });
}

/** DELETE /admin/group: the group's link stops working; whoever came in with it stays. */
export async function closeGroup(request: Request, env: Env): Promise<Response> {
  await managerOf(request, env);
  if (await first(env.DB.prepare('SELECT id FROM group_invite')))
    await env.DB.batch([env.DB.prepare('DELETE FROM group_invite'), logged(env, 'group-closed')]);
  return noContent();
}

/**
 * POST /admin/disconnect {player}: the account is no longer that player, and no link is out for
 * them. A manager cannot do it to an admin or to another manager.
 */
export async function disconnect(request: Request, env: Env): Promise<Response> {
  const by = await managerOf(request, env);
  const player = await known(env, (await fieldsOf(request, ['player'])).player);
  const member = await first(
    env.DB.prepare('SELECT user, manager FROM members WHERE player_id = ?1').bind(player),
  );
  if (member && !by.admin) {
    const user = text(member, 'user');
    const manages = int(member, 'manager') === 1 || isAdmin(env, user);
    if (manages && user !== by.user) throw new HttpError(403, 'Not allowed');
  }
  await env.DB.batch([
    ...['members', 'invites'].map((table) =>
      env.DB.prepare(`DELETE FROM ${table} WHERE player_id = ?1`).bind(player),
    ),
    ...(member ? [logged(env, 'disconnect')] : []),
  ]);
  return noContent();
}

/**
 * POST /admin/manager {player, manager}: names a connected player a manager, or no longer. Admins
 * alone.
 */
export async function nameManager(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const { player, manager } = await fieldsOf(request, ['player', 'manager']);
  if (typeof manager !== 'boolean') throw new HttpError(400, 'Invalid request');
  const id = await known(env, player);
  const member = await first(
    env.DB.prepare('SELECT manager FROM members WHERE player_id = ?1').bind(id),
  );
  if (!member) throw new HttpError(409, 'Not connected');
  if (int(member, 'manager') !== Number(manager))
    await env.DB.batch([
      env.DB.prepare('UPDATE members SET manager = ?1 WHERE player_id = ?2').bind(
        Number(manager),
        id,
      ),
      logged(env, manager ? 'manager' : 'manager-end'),
    ]);
  return noContent();
}

const playersOf = async (found: Statement): Promise<number[]> =>
  (await all(found)).map((row) => int(row, 'player_id'));
/** The players someone is already. */
const membersOf = (env: Env) =>
  playersOf(env.DB.prepare('SELECT player_id FROM members ORDER BY player_id'));

/**
 * GET /admin/people: who is connected, who manages, which personal links still work, and whether
 * the group's does.
 */
export async function people(request: Request, env: Env): Promise<Response> {
  await managerOf(request, env);
  const since = Date.now() - INVITE_MS;
  const [members, managers, invited, group] = await Promise.all([
    membersOf(env),
    playersOf(env.DB.prepare('SELECT player_id FROM members WHERE manager = 1 ORDER BY player_id')),
    playersOf(
      env.DB.prepare(
        'SELECT player_id FROM invites WHERE created_at >= ?1 ORDER BY player_id',
      ).bind(since),
    ),
    first(env.DB.prepare('SELECT id FROM group_invite WHERE created_at >= ?1').bind(since)),
  ]);
  return json({ members, managers, invited, group: group !== undefined });
}

const spent = () => new HttpError(404, 'The link was used or has expired');

/** Throws unless this is the code of the group's link, and it still works. */
async function checkGroup(env: Env, code: string): Promise<void> {
  const found = await first(
    env.DB.prepare('SELECT id FROM group_invite WHERE code_hash = ?1 AND created_at >= ?2').bind(
      await groupHash(env, code),
      Date.now() - INVITE_MS,
    ),
  );
  if (!found) throw spent();
}

function codeOf(value: unknown): string {
  if (typeof value !== 'string' || !TOKEN.test(value)) throw new HttpError(400, 'Invalid link');
  return value;
}

/** POST /me/group {code}: the group's link, opened: which players have an account already. */
export async function openGroup(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await limited(env, 'WRITE_LIMITER', user, 'join');
  await checkGroup(env, codeOf((await fieldsOf(request, ['code'])).code));
  return json({ members: await membersOf(env) });
}

/**
 * POST /me/player {player, code, group?}: a link, opened by someone signed in who says it is them.
 * A personal one works once; the group's for everyone, each for a player nobody is yet.
 */
export async function join(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await limited(env, 'WRITE_LIMITER', user, 'join');
  const body = await fieldsOf(request, ['player', 'code'], ['group']);
  const code = codeOf(body.code);
  if (typeof body.player !== 'number') throw new HttpError(400, 'Invalid link');
  // Someone who is a player already keeps the link for whom it was meant.
  if (await memberOf(env, user)) throw taken();
  let player = body.player;
  if (body.group === true) {
    await checkGroup(env, code);
    player = await known(env, player);
  } else {
    const used = await first(
      env.DB.prepare(
        'DELETE FROM invites WHERE player_id = ?1 AND code_hash = ?2 AND created_at >= ?3 RETURNING player_id',
      ).bind(player, await inviteHash(env, code), Date.now() - INVITE_MS),
    );
    if (!used) throw spent();
  }
  // Nobody takes the place of someone who is that player already, not even at the same moment.
  const joined = await first(
    env.DB.prepare(
      'INSERT INTO members (user, player_id) VALUES (?1, ?2) ON CONFLICT DO NOTHING RETURNING player_id',
    ).bind(user, player),
  );
  if (!joined) throw taken();
  // A personal link still out for them would be of no use.
  await env.DB.batch([
    env.DB.prepare('DELETE FROM invites WHERE player_id = ?1').bind(player),
    logged(env, 'join'),
  ]);
  return json({ player });
}
