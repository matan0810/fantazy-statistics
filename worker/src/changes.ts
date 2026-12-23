import { accountCode } from '../../shared/account';
import { isObject, parseLeague } from '../../shared/parse';
import {
  parseSeasonDoc,
  sameSeason,
  seasonDoc,
  withSeason,
  type SeasonDoc,
} from '../../shared/seasonDoc';
import type { League } from '../../shared/types';
import type { Env } from './env';
import { HttpError, json, readJson } from './http';
import { readLeague } from './league';
import { adminOf } from './session';
import { all, first, int, intOrNull, textOrNull, type Row, type Statement } from './sql';

const BODY_BYTES = 32_000;
/** As many as the admin screen lists. */
const LISTED = 50;

/** The body, holding exactly these fields: an unknown one is refused, not ignored. */
async function fieldsOf(request: Request, names: string[]) {
  const body = await readJson(request, BODY_BYTES);
  if (!isObject(body) || Object.keys(body).sort().join() !== names.sort().join())
    throw new HttpError(400, 'Invalid request');
  return body;
}

async function current(env: Env) {
  const [state, league] = await Promise.all([
    first(env.DB.prepare('SELECT revision, last_season FROM state WHERE id = 1')),
    readLeague(env.DB).then(parseLeague),
  ]);
  if (!state || int(state, 'revision') === 0) throw new HttpError(503, 'No data yet');
  return { league, revision: int(state, 'revision'), lastSeason: int(state, 'last_season') };
}

const stale = () => new HttpError(409, 'The league has changed since');

/** The season's rows, written anew. */
function rows({ DB }: Env, id: number, doc: SeasonDoc | null): Statement[] {
  const clear = ['results', 'proofs'].map((table) =>
    DB.prepare(`DELETE FROM ${table} WHERE season_id = ?1`).bind(id),
  );
  if (!doc) return [...clear, DB.prepare('DELETE FROM seasons WHERE id = ?1').bind(id)];
  return [
    ...clear,
    DB.prepare(
      `INSERT INTO seasons (id, competition, year, name, points_lost) VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT (id) DO UPDATE SET competition = ?2, year = ?3, name = ?4, points_lost = ?5`,
    ).bind(id, doc.competition, doc.year, doc.name, Number(doc.pointsLost)),
    ...doc.results.map((r) =>
      DB.prepare(
        'INSERT INTO results (season_id, player_id, rank, points, team, coach) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
      ).bind(id, r.player, r.rank, r.points, r.team, r.coach),
    ),
    ...doc.proofs.map((path, i) =>
      DB.prepare('INSERT INTO proofs (season_id, position, path) VALUES (?1, ?2, ?3)').bind(
        id,
        i,
        path,
      ),
    ),
  ];
}

interface Change {
  id: number;
  before: SeasonDoc | null;
  after: SeasonDoc | null;
  undoes: number | null;
}

/**
 * Writes one change, with its line in the log, all or nothing. It holds only if the league is
 * still at the revision it was checked against: otherwise the first statement sets a null where
 * none is allowed, and the whole batch falls.
 */
async function write(env: Env, user: string, revision: number, change: Change): Promise<Response> {
  const { id, before, after, undoes } = change;
  const kept = (doc: SeasonDoc | null) => (doc ? JSON.stringify(doc) : null);
  try {
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE state SET revision = CASE revision WHEN ?1 THEN revision + 1 END,
           last_season = max(last_season, ?2) WHERE id = 1`,
      ).bind(revision, id),
      ...rows(env, id, after),
      env.DB.prepare(
        'INSERT INTO changes (at, by_code, season_id, before, after, undoes) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
      ).bind(Date.now(), accountCode(user), id, kept(before), kept(after), undoes),
    ]);
  } catch (error) {
    const now = await first(env.DB.prepare('SELECT revision FROM state WHERE id = 1'));
    if (now && int(now, 'revision') !== revision) throw stale();
    throw error;
  }
  return json({ season: id, revision: revision + 1 });
}

/** The league as it would be; a season that does not fit it is the caller's mistake. */
function fits(league: League, id: number, doc: SeasonDoc | null): void {
  try {
    withSeason(league, id, doc);
  } catch {
    throw new HttpError(400, 'The season does not fit the league');
  }
}

/** Every screenshot was there before, or is one the server has. */
async function checkProofs(env: Env, proofs: string[], before: SeasonDoc | null): Promise<void> {
  if (new Set(proofs).size !== proofs.length) throw new HttpError(400, 'Invalid season');
  for (const path of proofs) {
    if (before?.proofs.includes(path)) continue;
    const found = await first(
      env.DB.prepare('SELECT path FROM pictures WHERE path = ?1').bind(path),
    );
    if (!found) throw new HttpError(400, 'Unknown picture');
  }
}

/** POST /admin/season {id, revision, season}: a new season (id null), or one in place of what was. */
export async function saveSeason(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  const body = await fieldsOf(request, ['id', 'revision', 'season']);
  let after: SeasonDoc;
  try {
    after = parseSeasonDoc(body.season);
  } catch {
    throw new HttpError(400, 'Invalid season');
  }
  const { league, revision, lastSeason } = await current(env);
  if (body.revision !== revision) throw stale();
  const known = league.seasons.find((s) => s.id === body.id);
  if (body.id !== null && !known) throw new HttpError(400, 'Unknown season');
  const id = known?.id ?? Math.max(lastSeason, ...league.seasons.map((s) => s.id)) + 1;
  const before = seasonDoc(league, id);
  if (sameSeason(before, after)) return json({ season: id, revision });
  fits(league, id, after);
  await checkProofs(env, after.proofs, before);
  return write(env, user, revision, { id, before, after, undoes: null });
}

const kept = (row: Row, key: string): SeasonDoc | null => {
  const saved = textOrNull(row, key);
  return saved === null ? null : parseSeasonDoc(JSON.parse(saved));
};

/**
 * POST /admin/undo {change}: the season goes back to what it was before that change, as long as
 * nothing changed it since. It is a change like any other, so it can be undone too.
 */
export async function undo(request: Request, env: Env): Promise<Response> {
  const user = await adminOf(request, env);
  const { change } = await fieldsOf(request, ['change']);
  if (typeof change !== 'number' || !Number.isSafeInteger(change))
    throw new HttpError(400, 'Invalid request');
  const row = await first(env.DB.prepare('SELECT * FROM changes WHERE id = ?1').bind(change));
  if (!row) throw new HttpError(404, 'Not found');
  const { league, revision } = await current(env);
  const id = int(row, 'season_id');
  const now = seasonDoc(league, id);
  if (!sameSeason(now, kept(row, 'after'))) throw stale();
  const before = kept(row, 'before');
  fits(league, id, before);
  return write(env, user, revision, { id, before: now, after: before, undoes: change });
}

/** GET /admin/changes: the latest changes, newest first. */
export async function listChanges(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const found = await all(
    env.DB.prepare('SELECT * FROM changes ORDER BY id DESC LIMIT ?1').bind(LISTED),
  );
  return json({
    changes: found.map((row) => ({
      id: int(row, 'id'),
      at: int(row, 'at'),
      by: textOrNull(row, 'by_code'),
      season: int(row, 'season_id'),
      before: kept(row, 'before'),
      after: kept(row, 'after'),
      undoes: intOrNull(row, 'undoes'),
    })),
  });
}
