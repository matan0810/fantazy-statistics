import {
  isColour,
  isMedal,
  MAX_PLAYERS,
  nextColour,
  type Colour,
  type MedalName,
} from '../../shared/medals';
import { cleanText, LIMITS } from '../../shared/seasonDoc';
import type { Env } from './env';
import { fieldsOf, HttpError, json } from './http';
import { logged } from './log';
import { hit } from './rate';
import { adminOf, managerOf, memberOf, userOf } from './session';
import { all, first, int, text, type Statement } from './sql';

// The players: an admin or a manager adds them, and each chooses their own medal and colour. Who
// is which player, and who is a manager, is in people.ts.

export const taken = () => new HttpError(409, 'Taken');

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

export async function known(env: Env, id: unknown): Promise<number> {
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

/** A colour of the palette that nobody else has, so two lines of a chart never look the same. */
async function freeColour(env: Env, colour: unknown, player: number): Promise<Colour> {
  if (!isColour(colour)) throw new HttpError(400, 'Unknown colour');
  const other = await first(
    env.DB.prepare('SELECT id FROM players WHERE color = ?1 AND id <> ?2').bind(colour, player),
  );
  if (other) throw taken();
  return colour;
}

/** A player's medal, and their colour when it is sent (a page saved before there was one sends none). */
async function wear(env: Env, player: number, look: Record<string, unknown>) {
  const medal = await free(env, look.medal, player);
  const set = env.DB.prepare('UPDATE players SET medal = ?1 WHERE id = ?2').bind(medal, player);
  if (look.color === undefined) return write(env, player, [set]);
  const colour = await freeColour(env, look.color, player);
  return write(env, player, [
    set,
    // Two at the same moment for one colour: whoever is second keeps the one they had.
    env.DB.prepare(
      `UPDATE players SET color = ?1 WHERE id = ?2
         AND NOT EXISTS (SELECT 1 FROM players WHERE color = ?1 AND id <> ?2)`,
    ).bind(colour, player),
  ]);
}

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
  const { user } = await managerOf(request, env);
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
    logged(env, user, 'player-new', id),
  ]);
}

/** POST /admin/player/remove {player}: only one with no result, so no season can lose anyone. Admins alone: it is for good. */
export async function removePlayer(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  const player = await known(env, (await fieldsOf(request, ['player'])).player);
  const played = await first(
    env.DB.prepare('SELECT season_id FROM results WHERE player_id = ?1 LIMIT 1').bind(player),
  );
  if (played) throw new HttpError(423, 'The player has results');
  return write(env, player, [
    env.DB.prepare('DELETE FROM players WHERE id = ?1').bind(player),
    logged(env, user, 'player-delete', player),
  ]);
}

/** POST /admin/medal {player, medal, color?}: for a player who does not sign in. */
export async function giveMedal(request: Request, env: Env): Promise<Response> {
  await managerOf(request, env);
  const body = await fieldsOf(request, ['player', 'medal'], ['color']);
  return wear(env, await known(env, body.player), body);
}

/** POST /me/medal {medal, color?}: one's own, and nobody else's: the player is the session's, not the body's. */
export async function chooseLook(request: Request, env: Env): Promise<Response> {
  const user = await userOf(request, env);
  await hit(env, 'medal', user, 30, 60 * 60);
  const member = await memberOf(env, user);
  if (!member) throw new HttpError(403, 'Not a player');
  return wear(env, member.player, await fieldsOf(request, ['medal'], ['color']));
}
