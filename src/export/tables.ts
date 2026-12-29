import { seasonLabel } from '../domain/competitions';
import { medalTable, type Career } from '../domain/career';
import { standings, type Placing } from '../domain/stats';
import type { League, Player } from '../../shared/types';
import type { Strings } from '../i18n/strings';
import type { Sheet } from './xlsx';

type Name = (p: Player) => string;

export function standingsSheet(table: Placing[], t: Strings, name: Name): Sheet {
  const c = t.columns;
  return {
    name: t.finalStandings,
    head: [c.rank, c.player, c.team, c.coach, c.points, c.gap],
    rows: table.map((p) => [
      p.result.rank,
      name(p.player),
      p.result.team,
      p.result.coach,
      p.result.points,
      p.gap,
    ]),
  };
}

export function medalSheet(table: Career[], t: Strings, name: Name): Sheet {
  const c = t.columns;
  return {
    name: t.medalTable,
    head: [c.rank, c.player, c.seasons, c.titles, c.seconds, c.thirds, c.podiums],
    rows: table.map((row, i) => [
      i + 1,
      name(row.player),
      row.appearances,
      row.titles,
      row.seconds,
      row.thirds,
      row.podiums,
    ]),
  };
}

/** Oldest first within each competition. */
const inOrder = (league: League) =>
  [...league.seasons].sort((a, b) => a.competition.localeCompare(b.competition) || a.year - b.year);

/** The whole league: every result of every season, and the medal table. */
export function leagueSheets(league: League, t: Strings, name: Name): Sheet[] {
  const c = t.columns;
  return [
    {
      name: t.seasons,
      head: [c.competition, c.season, c.leagueName, c.rank, c.player, c.team, c.coach, c.points],
      rows: inOrder(league).flatMap((season) =>
        standings(league, season).map((p) => [
          t.competition[season.competition],
          seasonLabel(season.year, season.competition),
          season.name ?? null,
          p.result.rank,
          name(p.player),
          p.result.team,
          p.result.coach,
          p.result.points,
        ]),
      ),
    },
    medalSheet(medalTable(league), t, name),
  ];
}

/** The same for a backup or another program: people by name, never by the site's own numbers. */
export const leagueData = (league: League, now: Date) => ({
  app: 'hall-of-fame',
  /** Of this shape. */
  version: 1,
  downloadedAt: now.toISOString(),
  players: league.players.map((p) => p.name),
  seasons: inOrder(league).map((season) => ({
    competition: season.competition,
    season: seasonLabel(season.year, season.competition),
    name: season.name ?? null,
    results: standings(league, season).map((p) => ({
      place: p.result.rank,
      player: p.player.name,
      team: p.result.team,
      coach: p.result.coach,
      points: p.result.points,
    })),
  })),
});
