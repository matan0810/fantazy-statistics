/**
 * How many requests Cloudflare's own rate limiters let through in a minute: from one address, or
 * for `WRITE_LIMITER` from one account. They count in memory and store nothing, so no trace of an
 * address is kept in the database, and a flood cannot use up the day's writes. The Worker enforces
 * them, and a test holds `wrangler.jsonc` to them.
 */
export const LIMITER_SECONDS = 60;
export const PER_MINUTE = {
  /** The league, a picture and the message to everyone. */
  READ_LIMITER: 60,
  /** Sign-ins started, and codes traded for a session: each counted apart. */
  SIGN_IN_LIMITER: 10,
  ERROR_LIMITER: 10,
  /** A whole family may share one address. */
  USE_LIMITER: 60,
  /** What an admin or a manager does, links opened, and medals changed: each counted apart. */
  WRITE_LIMITER: 60,
} as const;
export type Limiter = keyof typeof PER_MINUTE;
