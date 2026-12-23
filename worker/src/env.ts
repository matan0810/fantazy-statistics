import type { Sql } from './sql';

/** Cloudflare's own rate limiter: counts per key and minute, and stores nothing of ours. */
export interface Limiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/** What Cloudflare hands the Worker: the variables and bindings of `wrangler.jsonc`. */
export interface Env {
  /** The origins allowed to call the API from a browser, comma separated. */
  ALLOWED_ORIGINS: string;
  /** The D1 database (`worker/migrations/`). */
  DB: Sql;
  /** Reads per address. */
  READ_LIMITER: Limiter;
}
