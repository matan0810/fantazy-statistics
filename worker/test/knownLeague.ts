import type { LeagueDoc } from '../../shared/leagueDoc';
import { MEDALS } from '../../shared/medals';
import type { League } from '../../shared/types';

const COLOURS = [
  '#6f93e6',
  '#d9566b',
  '#9cc463',
  '#a785e0',
  '#e09a52',
  '#45b48a',
  '#c3cad4',
  '#dcc25e',
  '#5fbfd0',
];

const known = (league: League): League => ({
  ...league,
  players: league.players
    .filter((p) => league.results.some((r) => r.player === p.id))
    .map((p) => ({
      ...p,
      medal: MEDALS[p.id - 1] ?? p.medal,
      color: COLOURS[p.id - 1] ?? p.color,
    })),
});

/**
 * The real league as the tests know it: the first players in the medals and colours they began
 * with, and nobody who never played. Players change theirs whenever they like, and
 * `scripts/pull-league.ts` brings that into the files; no test should fail for it.
 */
export const knownLeague = (doc: LeagueDoc): LeagueDoc => ({ ...doc, league: known(doc.league) });
