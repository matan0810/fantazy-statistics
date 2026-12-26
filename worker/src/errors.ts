import type { Sql } from './sql';

/**
 * Counts a failure of the server's own: the address's shape, as `ROUTES` has it, and the kind of
 * error, with nothing of who met it. Best effort: the database may be what failed.
 */
export async function recordError(sql: Sql, path: string, kind: string): Promise<void> {
  try {
    await sql
      .prepare(
        `INSERT INTO server_errors (path, kind, count, first_at, last_at) VALUES (?1, ?2, 1, ?3, ?3)
         ON CONFLICT (path, kind) DO UPDATE SET count = count + 1, last_at = excluded.last_at`,
      )
      .bind(path, kind, Date.now())
      .run();
  } catch {
    // The request still gets its answer, and the log line is already out.
  }
}

/** An error's class, and nothing it says, which may hold data. */
export const kindOf = (error: unknown): string =>
  error instanceof Error && /^\w{1,40}$/.test(error.name) ? error.name : 'unknown';
