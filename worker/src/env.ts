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
  /** The site's address, where a sign-in comes back to (its hash addresses follow). */
  SITE_URL: string;
  /** Google's OAuth client: sign-in is unavailable until both are set, and all else works. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** The key of every stored hash, a Worker secret the deploy makes once and never replaces. */
  ACCOUNT_PEPPER?: string;
  /** The admins' account codes, comma separated (shared/account.ts). No admin without it. */
  ADMIN_USERS?: string;
  /** The version deployed, and when, in milliseconds: set by the deploy. */
  VERSION?: string;
  DEPLOYED_AT?: string;
}
