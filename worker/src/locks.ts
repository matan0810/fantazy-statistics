import { HttpError } from './http';
import { all, first, int, type Sql } from './sql';

/** The seasons that can be changed now, and until when. All others are locked. */
export async function openSeasons(sql: Sql, now = Date.now()) {
  const rows = await all(
    sql.prepare('SELECT id, open_until FROM seasons WHERE open_until > ?1 ORDER BY id').bind(now),
  );
  return rows.map((row) => ({ season: int(row, 'id'), until: int(row, 'open_until') }));
}

/** Asked before any change to a season that is there: 423 when it is locked. */
export async function mustBeOpen(sql: Sql, id: number): Promise<void> {
  const open = await first(
    sql.prepare('SELECT id FROM seasons WHERE id = ?1 AND open_until > ?2').bind(id, Date.now()),
  );
  if (!open) throw new HttpError(423, 'The season is locked');
}
