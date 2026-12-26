import { handle } from './app';
import { cleanUp } from './cleanup';
import type { Env } from './env';
import { kindOf, recordError } from './errors';

// The main file exports only the handlers: Cloudflare treats every named export of it as an
// entry point, so anything else (a constant, a helper) lives in another module.
export default {
  fetch: handle,
  // The schedule of wrangler.jsonc: deletions that happen on time, not on a request.
  scheduled: async (_event: unknown, env: Env): Promise<void> => {
    try {
      await cleanUp(env);
    } catch (error) {
      await recordError(env.DB, 'schedule', kindOf(error));
      throw error;
    }
  },
};
