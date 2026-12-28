import { PER_MINUTE, type Limiter } from '../../shared/limits';
import type { RateLimiter } from '../src/env';

/** Rate limiters like Cloudflare's, each letting through as many as `most` says of it. */
export function localLimiters(most: (name: Limiter) => number): Record<Limiter, RateLimiter> {
  const limiter = (name: Limiter): RateLimiter => {
    const seen = new Map<string, number>();
    return {
      limit: async ({ key }) => {
        const times = (seen.get(key) ?? 0) + 1;
        seen.set(key, times);
        return { success: times <= most(name) };
      },
    };
  };
  return {
    READ_LIMITER: limiter('READ_LIMITER'),
    SIGN_IN_LIMITER: limiter('SIGN_IN_LIMITER'),
    ERROR_LIMITER: limiter('ERROR_LIMITER'),
    USE_LIMITER: limiter('USE_LIMITER'),
    WRITE_LIMITER: limiter('WRITE_LIMITER'),
  };
}
/** The limits as they are deployed, for one test's minute. */
export const deployedLimiters = () => localLimiters((name) => PER_MINUTE[name]);
/** For the browser test, which sends a day's worth in a few seconds, all from one address. */
export const noLimits = () => localLimiters(() => Infinity);
