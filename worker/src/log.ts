import type { Act } from '../../shared/site';
import type { Env } from './env';
import type { Statement } from './sql';

/**
 * A line in the log for what was done to the site or to a player: the act and its time, and nothing
 * else. Not who did it and not to which player. Changes of results are in changes.ts.
 */
export const logged = (env: Env, act: Act): Statement =>
  env.DB.prepare('INSERT INTO changes (at, season_id, site) VALUES (?1, 0, ?2)').bind(
    Date.now(),
    act,
  );
