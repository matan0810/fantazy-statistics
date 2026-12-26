import { parseMe, TOKEN, type Me } from '../../shared/account';
import type { Correction } from '../../shared/correction';
import type { MedalName } from '../../shared/medals';
import { isObject, PICTURE_PATH } from '../../shared/parse';
import {
  isAct,
  parseSiteOverview,
  type MessageDays,
  type Act,
  type SiteMessage,
  type SiteOverview,
} from '../../shared/site';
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

export interface PlayerSaved {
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
export const giveMedal = (token: string, player: number, medal: MedalName, color: string) =>
  change(token, '/admin/medal', { player, medal, color });
/** The signed-in player's own medal and colour: the server knows which player that is. */
export const chooseMedal = (token: string, medal: MedalName, color: string) =>
  change(token, '/me/medal', { medal, color });

async function newLink(token: string, path: string, body: object): Promise<string> {
  const answer = await ask(token, 'POST', path, body);
  if (!isObject(answer) || typeof answer.code !== 'string' || !TOKEN.test(answer.code))
    throw new ApiError(500);
  return answer.code;
}
/** The code of a personal link for a player, and of the link for the whole group. */
export const invitePlayer = (token: string, player: number) =>
  newLink(token, '/admin/invite', { player });
export const inviteGroup = (token: string) => newLink(token, '/admin/group', {});
export const closeGroup = (token: string) => ask(token, 'DELETE', '/admin/group');
export const disconnectPlayer = (token: string, player: number) =>
  ask(token, 'POST', '/admin/disconnect', { player });
export const nameManager = (token: string, player: number, manager: boolean) =>
  ask(token, 'POST', '/admin/manager', { player, manager });

/** The signed-in account is this player from now on, by a personal link or the group's. */
export const joinPlayer = (token: string, player: number, code: string, group = false) =>
  ask(token, 'POST', '/me/player', { player, code, ...(group && { group }) });

const numbers = (raw: unknown): number[] =>
  Array.isArray(raw) ? raw.filter((v) => typeof v === 'number') : [];

/** The players someone is already, for whoever opened the group's link. */
export async function openGroup(token: string, code: string): Promise<number[]> {
  const answer = await ask(token, 'POST', '/me/group', { code });
  if (!isObject(answer)) throw new ApiError(500);
  return numbers(answer.members);
}

export interface People {
  /** Players connected to an account, those of them who manage, and those with a personal link out. */
  members: number[];
  managers: number[];
  invited: number[];
  /** The group's link still works. */
  group: boolean;
}

export async function askPeople(token: string): Promise<People> {
  const answer = await ask(token, 'GET', '/admin/people');
  if (!isObject(answer)) throw new ApiError(500);
  return {
    members: numbers(answer.members),
    managers: numbers(answer.managers),
    invited: numbers(answer.invited),
    group: answer.group === true,
  };
}

export interface Change {
  id: number;
  at: number;
  season: number;
  before: SeasonDoc | null;
  after: SeasonDoc | null;
  undoes: number | null;
  /** A line of the time when a locked season could be opened: nothing changed in it. */
  opening: boolean;
  /** Something done to the site itself or to a player, and to no season. */
  site: Act | null;
  /** Which player it was done to; they may be deleted since. */
  player: number | null;
  /** The code of the account that did it; null once that account is deleted. */
  by: string | null;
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
  changes: Change[];
}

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
    site: isAct(raw.site) ? raw.site : null,
    player: typeof raw.player === 'number' ? raw.player : null,
    by: typeof raw.by === 'string' ? raw.by : null,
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
    changes: answer.changes.map(parseChange),
  };
}

/** The site as a whole. Every change to it is answered with how it stands now. */
const siteCall = async (token: string, method: string, path: string, body?: object) =>
  parseSiteOverview(await ask(token, method, path, body));
export const askSite = (token: string): Promise<SiteOverview> =>
  siteCall(token, 'GET', '/admin/site');
export const putMessage = (token: string, message: SiteMessage & { days: MessageDays }) =>
  siteCall(token, 'POST', '/admin/message', message);
export const takeMessageDown = (token: string) => siteCall(token, 'DELETE', '/admin/message');
export const pauseSignIn = (token: string, paused: boolean) =>
  siteCall(token, 'POST', '/admin/pause', { paused });
export const settleError = (token: string, id: number) =>
  siteCall(token, 'DELETE', `/admin/errors/${id}`);
