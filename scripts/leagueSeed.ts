/**
 * The site's data files as SQL that fills the server's empty database, once. The revision
 * comes along, so a database made again goes on from it. Pure: the league in, SQL out, so a test can
 * run it against the real migrations (worker/test/seed.test.ts).
 */
import type { LeagueDoc } from '../shared/leagueDoc.ts';

const value = (v: string | number | null) =>
  v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`;

/** True until the league is in: afterwards the server's data is the truth, never a file's. */
const EMPTY = '(SELECT revision FROM state WHERE id = 1) = 0';

const insert = (into: string, values: (string | number | null)[]) =>
  `INSERT INTO ${into} SELECT ${values.map(value).join(', ')} WHERE ${EMPTY};`;

export function leagueSeed({ revision, league }: LeagueDoc): string {
  const { players, seasons, results, proofs } = league;
  return [
    ...players.map((p) =>
      insert('players (id, name_he, name_en, color, medal)', [
        p.id,
        p.name.he,
        p.name.en,
        p.color,
        p.medal,
      ]),
    ),
    ...seasons.map((s) =>
      insert('seasons (id, competition, year, name, points_lost)', [
        s.id,
        s.competition,
        s.year,
        s.name ?? null,
        Number(s.pointsLost),
      ]),
    ),
    ...results.map((r) =>
      insert('results (season_id, player_id, rank, points, team, coach)', [
        r.season,
        r.player,
        r.rank,
        r.points,
        r.team,
        r.coach,
      ]),
    ),
    ...[...proofs].flatMap(([season, paths]) =>
      paths.map((path, i) => insert('proofs (season_id, position, path)', [season, i, path])),
    ),
    `UPDATE state SET revision = ${revision} WHERE revision = 0;`,
    '',
  ].join('\n');
}
