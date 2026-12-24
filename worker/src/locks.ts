import { all, first, int, type Sql } from './sql';

/** The seasons that can be changed now, and until when. All others are locked. */
export async function openSeasons(sql: Sql, now = Date.now()) {
  const rows = await all(
    sql.prepare('SELECT id, open_until FROM seasons WHERE open_until > ?1 ORDER BY id').bind(now),
  );
  return rows.map((row) => ({ season: int(row, 'id'), until: int(row, 'open_until') }));
}

/** Asked before a season that is there is written anew. */
export async function isOpen(sql: Sql, id: number): Promise<boolean> {
  const open = await first(
    sql.prepare('SELECT id FROM seasons WHERE id = ?1 AND open_until > ?2').bind(id, Date.now()),
  );
  return open !== undefined;
}
