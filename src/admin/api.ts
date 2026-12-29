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

// An answer that does not say what it should is as good as a refusal.
function object(raw: unknown) {
  if (!isObject(raw)) throw new ApiError(500);
  return raw;
}
function number(raw: unknown): number {
  if (typeof raw !== 'number') throw new ApiError(500);
  return raw;
}
function text(raw: unknown, shape: RegExp): string {
  if (typeof raw !== 'string' || !shape.test(raw)) throw new ApiError(500);
  return raw;
}
function list<T>(raw: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(raw)) throw new ApiError(500);
  return raw.map(read);
}

export async function openSession(code: string, secret: string): Promise<string> {
  const answer = object(await ask('', 'POST', '/auth/session', { code, secret }));
  return text(answer.token, TOKEN);
}

export const endSession = (token: string) => ask(token, 'DELETE', '/auth/session');
export const askMe = async (token: string): Promise<Me> => parseMe(await ask(token, 'GET', '/me'));
export const deleteAccount = (token: string) => ask(token, 'DELETE', '/me');

export interface Saved {
  season: number;
  revision: number;
}

function parseSaved(raw: unknown): Saved {
  const { season, revision } = object(raw);
  return { season: number(season), revision: number(revision) };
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
  const answer = object(await ask(token, 'POST', '/admin/pictures', { jpeg }));
  return text(answer.path, PICTURE_PATH);
}

export interface PlayerSaved {
  player: number;
  revision: number;
}

/** A change to a player, or a medal: answered with the player and the league's new revision. */
async function change(token: string, path: string, body: object): Promise<PlayerSaved> {
  const { player, revision } = object(await ask(token, 'POST', path, body));
  return { player: number(player), revision: number(revision) };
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
  const answer = object(await ask(token, 'POST', path, body));
  return text(answer.code, TOKEN);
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

/** The players someone is already, for whoever opened the group's link. */
export async function openGroup(token: string, code: string): Promise<number[]> {
  const answer = object(await ask(token, 'POST', '/me/group', { code }));
  return list(answer.members, number);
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
  const { members, managers, invited, group } = object(await ask(token, 'GET', '/admin/people'));
  return {
    members: list(members, number),
    managers: list(managers, number),
    invited: list(invited, number),
    group: group === true,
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
  /** Something done to the site itself or to a player, and to no season: the act, not by whom. */
  site: Act | null;
  /** The code of the account that changed the results; null once that account is deleted. */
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
  const { id, at, season, before, after, undoes, opening, site, by } = object(raw);
  return {
    id: number(id),
    at: number(at),
    season: number(season),
    before: docOrNull(before),
    after: docOrNull(after),
    undoes: typeof undoes === 'number' ? undoes : null,
    opening: opening === true,
    site: isAct(site) ? site : null,
    by: typeof by === 'string' ? by : null,
  };
}

function parseOpen(raw: unknown): Open {
  const { season, until } = object(raw);
  return { season: number(season), until: number(until) };
}

export async function askOverview(token: string): Promise<Overview> {
  const { open, confirmed, changes } = object(await ask(token, 'GET', '/admin/overview'));
  return {
    open: list(open, parseOpen),
    confirmed: typeof confirmed === 'number' ? confirmed : null,
    changes: list(changes, parseChange),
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
