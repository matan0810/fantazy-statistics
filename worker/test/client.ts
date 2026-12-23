import { beforeEach, vi } from 'vitest';
import { leagueSeed } from '../../scripts/leagueSeed';
import { builtIn } from '../../src/domain/league';
import { handle } from '../src/app';
import type { Env } from '../src/env';
import { testDatabase } from './sqlite';

export const SITE = 'https://site.test';

/** The Worker as the tests call it: a fresh database, holding the real league, every test. */
export const env: Env & { DB: ReturnType<typeof testDatabase> } = {
  ALLOWED_ORIGINS: `${SITE},http://localhost:5173`,
  DB: testDatabase(),
  READ_LIMITER: { limit: async () => ({ success: true }) },
};

beforeEach(() => {
  env.DB = testDatabase();
  env.DB.raw.exec(leagueSeed(builtIn));
  env.READ_LIMITER = { limit: async () => ({ success: true }) };
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

export const call = (path: string, init: RequestInit = {}) =>
  handle(new Request(`https://api.test${path}`, init), env);
