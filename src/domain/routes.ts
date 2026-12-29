import { isSignInError, TOKEN } from '../../shared/account';
import { isCompetition } from '../../shared/parse';
import type { CompetitionId, League, Season } from '../../shared/types';
import { MAIN_COMPETITION } from './competitions';
import { latestSeason, seasonById } from './stats';

/** The records page shows one chapter at a time; the first is the page's own address. */
export const RECORD_CHAPTERS = ['progress', 'margins', 'stories', 'leaders'] as const;
export type RecordChapterId = (typeof RECORD_CHAPTERS)[number];

/**
 * What a player's page is open on: their trophies, every season, the seasons of one competition,
 * or their rivals. Unsaid, it is the trophies, or the seasons while there is no trophy yet.
 */
export type PlayerView = 'trophies' | 'seasons' | 'rivals' | CompetitionId;

/** The screens that take nothing: an address is only the screen's name. */
const PLAIN_SCREENS = [
  'players',
  'quiz',
  'about',
  // The tour of the site, over the home page.
  'how-to-use',
  // Where a player chooses their medal and colour.
  'my-medal',
  // The look, the language and the account.
  'settings',
] as const;
type PlainScreen = (typeof PLAIN_SCREENS)[number];
type PlainRoute = { [Name in PlainScreen]: { name: Name } }[PlainScreen];

export type Route =
  | { name: 'home' }
  | PlainRoute
  /** The seasons of one competition, one at a time: the newest, unless one is said. */
  | { name: 'seasons'; competition?: CompetitionId; id?: number }
  /** The same screen on a season opened from elsewhere, with the way back there. */
  | { name: 'season'; id: number }
  | { name: 'player'; id: number; view?: PlayerView }
  | { name: 'lines'; competition?: CompetitionId }
  | { name: 'records'; chapter?: RecordChapterId }
  | { name: 'duel'; ids: [number, number] }
  /** The owner's area: its home, the players, a new season, or one being corrected. */
  | { name: 'admin'; edit?: number | 'new' | 'players' }
  /** A player's personal link, which connects whoever opens it to them, once. */
  | { name: 'join'; id: number; code: string }
  /** The group's link: whoever opens it says which player they are. */
  | { name: 'join-group'; code: string }
  /** Where a sign-in comes back to: a one-time code, or why there is none. */
  | { name: 'signed-in'; end: string };

export type SeasonsRoute = Extract<Route, { name: 'season' | 'seasons' }>;

/** The season a screen shows, if it is the screen of the seasons. */
export function seasonShown(route: Route, league: League): Season | undefined {
  if (route.name === 'season') return seasonById(league, route.id);
  if (route.name !== 'seasons') return undefined;
  return route.id === undefined
    ? latestSeason(league, route.competition ?? MAIN_COMPETITION)
    : seasonById(league, route.id);
}

const isView = (v: unknown): v is PlayerView =>
  v === 'trophies' || v === 'seasons' || v === 'rivals' || isCompetition(v);

const isPlain = (v: unknown): v is PlainScreen => PLAIN_SCREENS.some((name) => name === v);

/** Digits only: Number() would also read '1e1', ' 4' or '0x4'. */
const readId = (raw = '') => (/^\d{1,6}$/.test(raw) ? Number(raw) : NaN);

/** The screen's name and the two things an address may say after it. */
const partsOf = (hash: string) => hash.replace(/^#\/?/, '').split(/[/?]/);

/**
 * Every screen has its own address in the hash, so it can be shared and survives a
 * reload, and so has every tab of a screen.
 * Unknown addresses fall back to home. `#/stats` is the old address of records.
 */
export function parseRoute(hash: string, league: League): Route {
  const [name, rawId, rawMore] = partsOf(hash);
  const id = readId(rawId);
  const isPlayer = (player: number) => league.players.some((p) => p.id === player);
  if (name === 'season' && league.seasons.some((s) => s.id === id)) return { name, id };
  if (name === 'player' && isPlayer(id))
    return isView(rawMore) ? { name, id, view: rawMore } : { name, id };
  const rival = readId(rawMore);
  if (name === 'seasons' && isCompetition(rawId))
    return league.seasons.some((s) => s.id === rival && s.competition === rawId)
      ? { name, competition: rawId, id: rival }
      : { name, competition: rawId };
  if (name === 'seasons' || name === 'lines')
    return isCompetition(rawId) ? { name, competition: rawId } : { name };
  if (name === 'duel' && id !== rival && isPlayer(id) && isPlayer(rival))
    return { name, ids: [id, rival] };
  if (isPlain(name)) return { name };
  // The site's own privacy page, until the owner's sites shared one: About leads there.
  if (name === 'privacy') return { name: 'about' };
  if (name === 'admin') {
    if (rawId === 'new' || rawId === 'players') return { name, edit: rawId };
    return league.seasons.some((s) => s.id === id) ? { name, edit: id } : { name };
  }
  if (name === 'join' && rawId === 'group' && rawMore && TOKEN.test(rawMore))
    return { name: 'join-group', code: rawMore };
  if (name === 'join' && isPlayer(id) && rawMore && TOKEN.test(rawMore))
    return { name, id, code: rawMore };
  if (name === 'signed-in' && rawId && (TOKEN.test(rawId) || isSignInError(rawId)))
    return { name, end: rawId };
  if (name === 'records' || name === 'stats') {
    const chapter = RECORD_CHAPTERS.find((c) => c === rawId);
    return chapter ? { name: 'records', chapter } : { name: 'records' };
  }
  return { name: 'home' };
}

/** The address names a season or a player this league does not have (yet). */
export function isMissing(hash: string, league: League): boolean {
  const [name, first, second] = partsOf(hash);
  const lacks = (known: { id: number }[], raw: string | undefined) => {
    const id = readId(raw);
    return !Number.isNaN(id) && !known.some((one) => one.id === id);
  };
  switch (name) {
    case 'season':
    case 'admin':
      return lacks(league.seasons, first);
    case 'seasons':
      return isCompetition(first) && lacks(league.seasons, second);
    case 'player':
    case 'join':
      return lacks(league.players, first);
    case 'duel':
      return lacks(league.players, first) || lacks(league.players, second);
    default:
      return false;
  }
}

const address = (...parts: (string | number | undefined)[]) =>
  `#/${parts.filter((part) => part !== undefined).join('/')}`;

export function routeHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return address();
    case 'records':
      return address(route.name, route.chapter);
    case 'seasons':
      return address(route.name, route.competition, route.competition && route.id);
    case 'lines':
      return address(route.name, route.competition);
    case 'season':
      return address(route.name, route.id);
    case 'player':
      return address(route.name, route.id, route.view);
    case 'duel':
      return address(route.name, ...route.ids);
    case 'admin':
      return address(route.name, route.edit);
    case 'join':
      return address(route.name, route.id, route.code);
    case 'join-group':
      return address('join', 'group', route.code);
    case 'signed-in':
      return address(route.name, route.end);
    default:
      return address(route.name);
  }
}

export type Room = 'home' | 'seasons' | 'players' | 'records';

/** The room of the site a screen belongs to, lit in the header; the rest belong to none. */
export function roomOf(route: Route): Room | undefined {
  switch (route.name) {
    case 'home':
    case 'how-to-use':
      return 'home';
    case 'records':
      return 'records';
    case 'seasons':
    case 'season':
      return 'seasons';
    case 'players':
    case 'player':
    case 'duel':
    case 'lines':
    case 'quiz':
      return 'players';
    default:
      return undefined;
  }
}
