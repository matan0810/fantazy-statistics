import { parseMe, TOKEN, type Me } from '../../shared/account';
import type { Correction } from '../../shared/correction';
import type { MedalName } from '../../shared/medals';
import { isObject, PICTURE_PATH } from '../../shared/parse';
import { parseSeasonDoc, type SeasonDoc } from '../../shared/seasonDoc';

/** The calls to the server of whoever is signed in. Every answer is checked before anything uses it. */

const ANSWER_MS = 20_000;

/** The server refused, or (status 0) could not be reached. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The server answered ${status}`);
  }
}

async function ask(token: string, method: string, path: string, body?: object): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${__API_ORIGIN__}${path}`, {
      method,
      credentials: 'omit',
      cache: 'no-store',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(ANSWER_MS),
    });
  } catch {
    throw new ApiError(0);
  }
  if (!response.ok) throw new ApiError(response.status);
  return response.status === 204 ? null : response.json();
}

export async function openSession(code: string, secret: string): Promise<string> {
  const answer = await ask('', 'POST', '/auth/session', { code, secret });
  if (!isObject(answer) || typeof answer.token !== 'string' || !TOKEN.test(answer.token))
    throw new ApiError(500);
  return answer.token;
}

export const endSession = (token: string) => ask(token, 'DELETE', '/auth/session');
export const askMe = async (token: string): Promise<Me> => parseMe(await ask(token, 'GET', '/me'));
export const deleteAccount = (token: string) => ask(token, 'DELETE', '/me');

export interface Saved {
  season: number;
  revision: number;
}

function parseSaved(raw: unknown): Saved {
  if (!isObject(raw) || typeof raw.season !== 'number' || typeof raw.revision !== 'number')
    throw new ApiError(500);
  return { season: raw.season, revision: raw.revision };
}

export const saveSeason = async (
  token: string,
  id: number | null,
  revision: number,
  season: SeasonDoc,
): Promise<Saved> =>
  parseSaved(await ask(token, 'POST', '/admin/season', { id, revision, season }));

export const correctSeason = async (
  token: string,
  season: number,
  revision: number,
  fix: Correction,
): Promise<Saved> =>
  parseSaved(await ask(token, 'POST', '/admin/correct', { season, revision, ...fix }));

export const undoChange = async (token: string, change: number): Promise<Saved> =>
  parseSaved(await ask(token, 'POST', '/admin/undo', { change }));

export async function sendPicture(token: string, jpeg: string): Promise<string> {
  const answer = await ask(token, 'POST', '/admin/pictures', { jpeg });
  if (!isObject(answer) || typeof answer.path !== 'string' || !PICTURE_PATH.test(answer.path))
    throw new ApiError(500);
  return answer.path;
}

interface PlayerSaved {
  player: number;
  revision: number;
}

/** A change to a player, or a medal: answered with the player and the league's new revision. */
async function change(token: string, path: string, body: object): Promise<PlayerSaved> {
  const answer = await ask(token, 'POST', path, body);
  if (!isObject(answer) || typeof answer.player !== 'number' || typeof answer.revision !== 'number')
    throw new ApiError(500);
  return { player: answer.player, revision: answer.revision };
}

export const addPlayer = (token: string, player: { he: string; en: string; medal: MedalName }) =>
  change(token, '/admin/player', player);
export const removePlayer = (token: string, player: number) =>
  change(token, '/admin/player/remove', { player });
export const giveMedal = (token: string, player: number, medal: MedalName) =>
  change(token, '/admin/medal', { player, medal });
/** The signed-in player's own medal: the server knows which player that is. */
export const chooseMedal = (token: string, medal: MedalName) =>
  change(token, '/me/medal', { medal });

/** The code of a personal link for a player. */
export async function invitePlayer(token: string, player: number): Promise<string> {
  const answer = await ask(token, 'POST', '/admin/invite', { player });
  if (!isObject(answer) || typeof answer.code !== 'string' || !TOKEN.test(answer.code))
    throw new ApiError(500);
  return answer.code;
}
export const disconnectPlayer = (token: string, player: number) =>
  ask(token, 'POST', '/admin/disconnect', { player });
export const joinPlayer = (token: string, player: number, code: string) =>
  ask(token, 'POST', '/me/player', { player, code });

export interface Change {
  id: number;
  at: number;
  season: number;
  before: SeasonDoc | null;
  after: SeasonDoc | null;
  undoes: number | null;
  /** A line of the time when a locked season could be opened: nothing changed in it. */
  opening: boolean;
}

/** A season that can be changed now, and until when. */
export interface Open {
  season: number;
  until: number;
}

export interface Overview {
  open: Open[];
  /** Until when this session may make one correction to a locked season; null when it may not. */
  confirmed: number | null;
  /** Players connected to an account, and those with a personal link that still works. */
  members: number[];
  invited: number[];
  changes: Change[];
}

const numbers = (raw: unknown): number[] =>
  Array.isArray(raw) ? raw.filter((v) => typeof v === 'number') : [];

const docOrNull = (raw: unknown) => (raw === null ? null : parseSeasonDoc(raw));

export function parseChange(raw: unknown): Change {
  if (!isObject(raw)) throw new ApiError(500);
  const { id, at, season, undoes } = raw;
  if (typeof id !== 'number' || typeof at !== 'number' || typeof season !== 'number')
    throw new ApiError(500);
  return {
    id,
    at,
    season,
    before: docOrNull(raw.before),
    after: docOrNull(raw.after),
    undoes: typeof undoes === 'number' ? undoes : null,
    opening: raw.opening === true,
  };
}

function parseOpen(answer: unknown): Open[] {
  if (!isObject(answer) || !Array.isArray(answer.open)) throw new ApiError(500);
  return answer.open.map((raw: unknown) => {
    if (!isObject(raw) || typeof raw.season !== 'number' || typeof raw.until !== 'number')
      throw new ApiError(500);
    return { season: raw.season, until: raw.until };
  });
}

export async function askOverview(token: string): Promise<Overview> {
  const answer = await ask(token, 'GET', '/admin/overview');
  if (!isObject(answer) || !Array.isArray(answer.changes)) throw new ApiError(500);
  const confirmed = typeof answer.confirmed === 'number' ? answer.confirmed : null;
  return {
    open: parseOpen(answer),
    confirmed,
    members: numbers(answer.members),
    invited: numbers(answer.invited),
    changes: answer.changes.map(parseChange),
  };
}
