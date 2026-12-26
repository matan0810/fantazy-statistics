import { accountCode } from '../../shared/account';
import type { Act } from '../../shared/site';
import type { Env } from './env';
import type { Statement } from './sql';

/**
 * A line in the log for what was done to the site or to a player: that it was done, by whom and
 * when. No names, no codes of links and no words of a message. Changes of results are in changes.ts.
 */
export const logged = (env: Env, user: string, act: Act, player: number | null = null): Statement =>
  env.DB.prepare(
    'INSERT INTO changes (at, by_code, season_id, site, player_id) VALUES (?1, ?2, 0, ?3, ?4)',
  ).bind(Date.now(), accountCode(user), act, player);
