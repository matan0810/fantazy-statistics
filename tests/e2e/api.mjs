// The real Worker (worker/src/app.ts), run in Node for the browser test, on Node's own SQLite
// with the real migrations and the league brought in as a deploy does: the same code and SQL
// as on Cloudflare, with no account and no network.

import { createServer } from 'vite';

/** @param {string} origin where the site under test is served */
export async function startApi(origin) {
  // Vite loads the Worker's TypeScript as it is, with its extension-less imports.
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'silent',
  });
  const [{ handle }, { testDatabase }, { leagueSeed }, { builtIn }, { readLeague }] =
    await Promise.all(
      [
        '/worker/src/app.ts',
        '/worker/test/sqlite.ts',
        '/scripts/leagueSeed.ts',
        '/src/domain/league.ts',
        '/worker/src/league.ts',
      ].map((file) => vite.ssrLoadModule(file)),
    );
  const env = {
    ALLOWED_ORIGINS: origin,
    READ_LIMITER: { limit: async () => ({ success: true }) },
  };
  const reset = () => {
    env.DB = testDatabase();
    env.DB.raw.exec(leagueSeed(builtIn));
  };
  reset();
  const original = await readLeague(env.DB);
  // The Worker logs a line per request, which belongs in Cloudflare's log and not in this one.
  const print = console.log;
  console.log = (...line) => /^[A-Z]+ \//.test(String(line[0])) || print(...line);
  await vite.close();

  return {
    reset,
    /** Answers one request of the browser as the Worker would. */
    answer: async (route) => {
      const request = route.request();
      const answer = await handle(
        new Request(request.url(), {
          method: request.method(),
          headers: await request.allHeaders(),
        }),
        env,
      );
      await route.fulfill({
        status: answer.status,
        headers: Object.fromEntries(answer.headers),
        body: await answer.text(),
      });
    },
    /** A change to the league, as entering a result will make it. */
    sql: (...statements) =>
      env.DB.raw.exec([...statements, 'UPDATE state SET revision = revision + 1'].join(';\n')),
    /** The league with the champion's team of season 22 renamed, a revision later. */
    changed: (team) => ({
      revision: builtIn.revision + 1,
      ...original,
      results: original.results.map((r) => (r.season === 22 && r.rank === 1 ? { ...r, team } : r)),
    }),
  };
}
