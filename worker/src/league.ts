import type { RawLeague } from '../../shared/parse';
import type { Env } from './env';
import { HttpError, json, notModified } from './http';
import { address } from './rate';
import { all, first, int, intOrNull, text, textOrNull, type Sql } from './sql';

/** Goes up when the shape of the answer changes, so no device keeps a copy in the old one. */
const SHAPE = 2;

/**
 * The whole league in the form of the site's own data files (src/data/), which
 * `shared/parse.ts` checks on the other side.
 */
export async function readLeague(sql: Sql): Promise<RawLeague> {
  const [players, seasons, results, proofs] = await Promise.all([
    all(sql.prepare('SELECT * FROM players ORDER BY id')),
    all(sql.prepare('SELECT * FROM seasons ORDER BY id')),
    all(sql.prepare('SELECT * FROM results ORDER BY season_id, rank IS NULL, rank, player_id')),
    all(sql.prepare('SELECT * FROM proofs ORDER BY season_id, position')),
  ]);
  const paths: Record<string, string[]> = {};
  for (const row of proofs) (paths[int(row, 'season_id')] ??= []).push(text(row, 'path'));
  return {
    players: players.map((row) => ({
      id: int(row, 'id'),
      name: { he: text(row, 'name_he'), en: text(row, 'name_en') },
      color: text(row, 'color'),
      medal: textOrNull(row, 'medal'),
    })),
    seasons: seasons.map((row) => {
      const name = textOrNull(row, 'name');
      return {
        id: int(row, 'id'),
        competition: text(row, 'competition'),
        year: int(row, 'year'),
        ...(name === null ? {} : { name }),
        ...(int(row, 'points_lost') === 1 ? { pointsLost: true } : {}),
      };
    }),
    results: results.map((row) => ({
      season: int(row, 'season_id'),
      player: int(row, 'player_id'),
      rank: intOrNull(row, 'rank'),
      points: intOrNull(row, 'points'),
      team: textOrNull(row, 'team'),
      coach: textOrNull(row, 'coach'),
    })),
    proofs: paths,
  };
}

/** `If-None-Match` may hold several tags, and Cloudflare marks a compressed answer's as weak. */
const names = (header: string | null, tag: string) =>
  (header ?? '').split(',').some((entry) => entry.trim().replace(/^W\//, '') === tag);

/** Sixty reads a minute from one address, counted by Cloudflare and written nowhere of ours. */
export async function limitReads(request: Request, env: Env): Promise<void> {
  if (!(await env.READ_LIMITER.limit({ key: address(request) })).success)
    throw new HttpError(429, 'Too many requests', { 'Retry-After': '60' });
}

/** GET /league (`shared/leagueDoc.ts`): open to all, as the site is. A device that has the latest gets a bare 304. */
export async function getLeague(request: Request, env: Env): Promise<Response> {
  await limitReads(request, env);
  const state = await first(env.DB.prepare('SELECT revision FROM state WHERE id = 1'));
  const revision = state ? int(state, 'revision') : 0;
  // An empty league would look like a real answer: better none, and the site keeps its own.
  if (revision === 0) throw new HttpError(503, 'No data yet');

  const tag = `"${SHAPE}-${revision}"`;
  // Kept by the browser, but asked about every time, so a new result shows at once.
  const headers = { ETag: tag, 'Cache-Control': 'no-cache' };
  if (names(request.headers.get('If-None-Match'), tag)) return notModified(headers);
  return json({ revision, ...(await readLeague(env.DB)) }, 200, headers);
}
