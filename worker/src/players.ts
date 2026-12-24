import { TOKEN } from '../../shared/account';
import { INVITE_MS, isMedal, MAX_PLAYERS, nextColour, type MedalName } from '../../shared/medals';
import { cleanText, LIMITS } from '../../shared/seasonDoc';
import type { Env } from './env';
import { fieldsOf, HttpError, json, noContent } from './http';
import { keyed } from './pepper';
import { hit } from './rate';
import { adminOf, playerOf, userOf } from './session';
import { all, first, int, text, type Statement } from './sql';
import { newToken } from './tokens';

// The players: the admin adds them and hands each a personal link; whoever opens it signs in
// and is that player from then on, which lets them change one thing, their own medal.

const taken = () => new HttpError(409, 'Taken');

/** Writes a change to a player, raising the revision so every device sees it. */
async function write(env: Env, player: number, statements: Statement[]): Promise<Response> {
  try {
    await env.DB.batch([
      env.DB.prepare('UPDATE state SET revision = revision + 1 WHERE id = 1'),
      ...statements,
    ]);
  } catch (error) {
    // Two at the same moment for one medal: the database lets one of them have it.
    if (String(error).includes('UNIQUE')) throw taken();
    throw error;
  }
  const state = await first(env.DB.prepare('SELECT revision FROM state WHERE id = 1'));
  return json({ player, revision: state ? int(state, 'revision') : 0 });
}

async function known(env: Env, id: unknown): Promise<number> {
  if (typeof id !== 'number' || !Number.isSafeInteger(id))
    throw new HttpError(400, 'Invalid player');
  const row = await first(env.DB.prepare('SELECT id FROM players WHERE id = ?1').bind(id));
  if (!row) throw new HttpError(404, 'Unknown player');
  return id;
}

/** A medal of the gallery that nobody else wears. */
async function free(env: Env, medal: unknown, player: number): Promise<MedalName> {
  if (!isMedal(medal)) throw new HttpError(400, 'Unknown medal');
  const other = await first(
    env.DB.prepare('SELECT id FROM players WHERE medal = ?1 AND id <> ?2').bind(medal, player),
  );
  if (other) throw taken();
  return medal;
}

const wear = async (env: Env, player: number, medal: unknown) =>
  write(env, player, [
    env.DB.prepare('UPDATE players SET medal = ?1 WHERE id = ?2').bind(
      await free(env, medal, player),
      player,
    ),
  ]);

function nameOf(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value ||
    value.length > LIMITS.player ||
    cleanText(value) !== value
  )
    throw new HttpError(400, 'Invalid name');
  return value;
}

/** POST /admin/player {he, en, medal}: a new player, in the next free colour. */
export async function addPlayer(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const body = await fieldsOf(request, ['he', 'en', 'medal']);
  const [he, en] = [nameOf(body.he), nameOf(body.en)];
  const players = await all(env.DB.prepare('SELECT * FROM players'));
  if (players.length >= MAX_PLAYERS) throw new HttpError(400, 'Too many players');
  // Two of one name could not be told apart anywhere on the site.
  if (players.some((p) => text(p, 'name_he') === he || text(p, 'name_en') === en)) throw taken();
  const state = await first(env.DB.prepare('SELECT last_player FROM state WHERE id = 1'));
  const id =
    Math.max(state ? int(state, 'last_player') : 0, ...players.map((p) => int(p, 'id'))) + 1;
  const medal = await free(env, body.medal, id);
  const colour = nextColour(players.map((p) => text(p, 'color')));
  return write(env, id, [
    env.DB.prepare('UPDATE state SET last_player = ?1 WHERE id = 1').bind(id),
    env.DB.prepare(
      'INSERT INTO players (id, name_he, name_en, color, medal) VALUES (?1, ?2, ?3, ?4, ?5)',
    ).bind(id, he, en, colour, medal),
  ]);
}

/** POST /admin/player/remove {player}: only one with no result, so no season can lose anyone. */
export async function removePlayer(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const player = await known(env, (await fieldsOf(request, ['player'])).player);
  const played = await first(
    env.DB.prepare('SELECT season_id FROM results WHERE player_id = ?1 LIMIT 1').bind(player),
  );
  if (played) throw new HttpError(423, 'The player has results');
  return write(env, player, [env.DB.prepare('DELETE FROM players WHERE id = ?1').bind(player)]);
}

/** POST /admin/medal {player, medal}: for a player who does not sign in. */
export async function giveMedal(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const { player, medal } = await fieldsOf(request, ['player', 'medal']);
  return wear(env, await known(env, player), medal);
}

/** POST /admin/invite {player}: the code of a personal link, in place of the one before it. */
export async function invite(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const player = await known(env, (await fieldsOf(request, ['player'])).player);
  const member = env.DB.prepare('SELECT user FROM members WHERE player_id = ?1').bind(player);
  if (await first(member)) throw taken();
  const code = newToken();
  await env.DB.prepare(
    `INSERT INTO invites (player_id, code_hash, created_at) VALUES (?1, ?2, ?3)
     ON CONFLICT (player_id) DO UPDATE SET code_hash = ?2, created_at = ?3`,
  )
    .bind(player, await keyed(env, `invite:${code}`), Date.now())
    .run();
  return json({ code });
}

/** POST /admin/disconnect {player}: the account is no longer that player, and no link is out. */
export async function disconnect(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const player = await known(env, (await fieldsOf(request, ['player'])).player);
  await env.DB.batch(
    ['members', 'invites'].map((table) =>
      env.DB.prepare(`DELETE FROM ${table} WHERE player_id = ?1`).bind(player),
    ),
  );
  return noContent();
}

/** Which players are connected to an account, and which have a link that still works. */
export async function connections(env: Env) {
  const [members, invited] = await Promise.all([
    all(env.DB.prepare('SELECT player_id FROM members ORDER BY player_id')),
    all(
      env.DB.prepare(
        'SELECT player_id FROM invites WHERE created_at >= ?1 ORDER BY player_id',
      ).bind(Date.now() - INVITE_MS),
    ),
  ]);
  return {
    members: members.map((row) => int(row, 'player_id')),
    invited: invited.map((row) => int(row, 'player_id')),
  };
}

/** POST /me/player {player, code}: the personal link, opened by someone signed in. It works once. */
export async function join(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await hit(env, 'join', user, 10, 60 * 60);
  const { player, code } = await fieldsOf(request, ['player', 'code']);
  if (typeof player !== 'number' || typeof code !== 'string' || !TOKEN.test(code))
    throw new HttpError(400, 'Invalid link');
  // Someone who is a player already keeps the link for whom it was meant.
  if ((await playerOf(env, user)) !== null) throw taken();
  const spent = await first(
    env.DB.prepare(
      'DELETE FROM invites WHERE player_id = ?1 AND code_hash = ?2 AND created_at >= ?3 RETURNING player_id',
    ).bind(player, await keyed(env, `invite:${code}`), Date.now() - INVITE_MS),
  );
  if (!spent) throw new HttpError(404, 'The link was used or has expired');
  await env.DB.prepare('INSERT INTO members (user, player_id) VALUES (?1, ?2)')
    .bind(user, player)
    .run();
  return json({ player });
}

/** POST /me/medal {medal}: one's own, and nobody else's: the player is the session's, not the body's. */
export async function chooseMedal(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await hit(env, 'medal', user, 30, 60 * 60);
  const player = await playerOf(env, user);
  if (player === null) throw new HttpError(403, 'Not a player');
  return wear(env, player, (await fieldsOf(request, ['medal'])).medal);
}
