import { isSignInError, TOKEN } from '../../shared/account';
import { COMPETITION_IDS, type CompetitionId, type League } from '../../shared/types';

export type Route =
  | { name: 'home' }
  | { name: 'season'; id: number }
  | { name: 'player'; id: number; competition?: CompetitionId }
  | { name: 'records' }
  | { name: 'duel'; ids: [number, number] }
  | { name: 'quiz' }
  | { name: 'privacy' }
  /** The owner's area: its home, the players, a new season, or one being corrected. */
  | { name: 'admin'; edit?: number | 'new' | 'players' }
  /** A player's personal link, which connects whoever opens it to them, once. */
  | { name: 'join'; id: number; code: string }
  /** Where a player chooses their medal. */
  | { name: 'my-medal' }
  /** Where a sign-in comes back to: a one-time code, or why there is none. */
  | { name: 'signed-in'; end: string };

const isCompetition = (v: unknown): v is CompetitionId => COMPETITION_IDS.some((id) => id === v);

/** Digits only: Number() would also read '1e1', ' 4' or '0x4'. */
const readId = (raw = '') => (/^\d{1,6}$/.test(raw) ? Number(raw) : NaN);

/**
 * Every screen has its own address in the hash, so it can be shared and survives a
 * reload. A player's address may name a competition, to open their career on it.
 * Unknown addresses fall back to home. `#/stats` is the old address of records.
 */
export function parseRoute(hash: string, league: League): Route {
  const [name, rawId, rawMore] = hash.replace(/^#\/?/, '').split(/[/?]/);
  const id = readId(rawId);
  const isPlayer = (player: number) => league.players.some((p) => p.id === player);
  if (name === 'season' && league.seasons.some((s) => s.id === id)) return { name, id };
  if (name === 'player' && isPlayer(id))
    return isCompetition(rawMore) ? { name, id, competition: rawMore } : { name, id };
  const rival = readId(rawMore);
  if (name === 'duel' && id !== rival && isPlayer(id) && isPlayer(rival))
    return { name, ids: [id, rival] };
  if (name === 'quiz' || name === 'privacy' || name === 'my-medal') return { name };
  if (name === 'admin') {
    if (rawId === 'new' || rawId === 'players') return { name, edit: rawId };
    return league.seasons.some((s) => s.id === id) ? { name, edit: id } : { name };
  }
  if (name === 'join' && isPlayer(id) && rawMore && TOKEN.test(rawMore))
    return { name, id, code: rawMore };
  if (name === 'signed-in' && rawId && (TOKEN.test(rawId) || isSignInError(rawId)))
    return { name, end: rawId };
  if (name === 'records' || name === 'stats') return { name: 'records' };
  return { name: 'home' };
}

/** The address names a season or a player this league does not have (yet). */
export function isMissing(hash: string, league: League): boolean {
  return (
    /^#\/(?:season|player|duel|join)\/\d{1,6}(?:\/|$)/.test(hash) &&
    parseRoute(hash, league).name === 'home'
  );
}

export function routeHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'records':
      return '#/records';
    case 'quiz':
    case 'privacy':
    case 'my-medal':
      return `#/${route.name}`;
    case 'admin':
      return route.edit === undefined ? '#/admin' : `#/admin/${route.edit}`;
    case 'join':
      return `#/join/${route.id}/${route.code}`;
    case 'signed-in':
      return `#/signed-in/${route.end}`;
    case 'duel':
      return `#/duel/${route.ids.join('/')}`;
    case 'season':
      return `#/season/${route.id}`;
    case 'player':
      return route.competition
        ? `#/player/${route.id}/${route.competition}`
        : `#/player/${route.id}`;
  }
}
