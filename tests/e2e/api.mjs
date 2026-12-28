// The real Worker (worker/src/app.ts), run in Node for the browser test, on Node's own SQLite
// with the real migrations and the league brought in as a deploy does: the same code and SQL
// as on Cloudflare, with no account and no network.

import { createServer } from 'vite';

// ---------- A stand-in for Google ----------
// Signs in whoever the test names, with no page of its own: the Worker's address for Google is
// answered as Google would answer it, and its token address hands out an ID token.
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const CLIENT = 'e2e-client';
const granted = new Map();
const realFetch = globalThis.fetch;
globalThis.fetch = async (target, init) => {
  if (String(target) !== GOOGLE_TOKEN) return realFetch(target, init);
  const claims = granted.get(init.body.get('code'));
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return Response.json({ id_token: `${part({})}.${part(claims)}.signature` });
};
/** Google's way back to the Worker, for someone it knows as `sub`. */
function throughGoogle(address, sub) {
  const { searchParams: asked } = new URL(address);
  const code = `code-${granted.size}`;
  const exp = Date.now() / 1000 + 600;
  const nonce = asked.get('nonce');
  granted.set(code, { iss: 'https://accounts.google.com', aud: CLIENT, exp, sub, nonce });
  return `${asked.get('redirect_uri')}?${new URLSearchParams({ code, state: asked.get('state') })}`;
}

/** @param {string} site the address of the site under test */
export async function startApi(site) {
  // Vite loads the Worker's TypeScript as it is, with its extension-less imports.
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'silent',
  });
  const [
    { handle },
    { testDatabase },
    { leagueSeed },
    { builtIn },
    { readLeague },
    { knownLeague },
    { noLimits },
  ] = await Promise.all(
    [
      '/worker/src/app.ts',
      '/worker/test/sqlite.ts',
      '/scripts/leagueSeed.ts',
      '/src/domain/league.ts',
      '/worker/src/league.ts',
      '/worker/test/knownLeague.ts',
      '/worker/test/local.ts',
    ].map((file) => vite.ssrLoadModule(file)),
  );
  const env = {
    ALLOWED_ORIGINS: new URL(site).origin,
    SITE_URL: site,
    GOOGLE_CLIENT_ID: CLIENT,
    GOOGLE_CLIENT_SECRET: 'e2e-secret',
    ACCOUNT_PEPPER: 'a pepper for the browser test alone',
    ...noLimits(),
  };
  let sub = 'the owner';
  const reset = () => {
    env.DB = testDatabase();
    env.DB.raw.exec(leagueSeed(knownLeague(builtIn)));
  };
  reset();
  const original = await readLeague(env.DB);
  // The Worker logs a line per request, which belongs in Cloudflare's log and not in this one.
  const print = console.log;
  console.log = (...line) => /^[A-Z]+$/.test(String(line[0])) || print(...line);
  await vite.close();

  return {
    reset,
    /** Answers one request of the browser as the Worker would. */
    answer: async (route) => {
      const request = route.request();
      let answer = await handle(
        new Request(request.url(), {
          method: request.method(),
          headers: await request.allHeaders(),
          body: request.postDataBuffer() ?? undefined,
        }),
        env,
      );
      const to = answer.headers.get('Location') ?? '';
      if (to.startsWith('https://accounts.google.com/'))
        answer = await handle(new Request(throughGoogle(to, sub)), env);
      await route.fulfill({
        status: answer.status,
        headers: Object.fromEntries(answer.headers),
        body: Buffer.from(await answer.arrayBuffer()),
      });
    },
    /** Who Google finds signed in, from now on. */
    signsIn: (who) => (sub = who),
    /** Makes the account with this code an admin, as the repository's variable does. */
    admit: (code) => (env.ADMIN_USERS = code),
    /** A change to the league, as entering a result will make it. */
    sql: (...statements) =>
      env.DB.raw.exec([...statements, 'UPDATE state SET revision = revision + 1'].join(';\n')),
    /** What the server's database holds. */
    read: (query) => env.DB.raw.prepare(query).all(),
    /** The league with the champion's team of season 22 renamed, a revision later. */
    changed: (team) => ({
      revision: builtIn.revision + 1,
      ...original,
      results: original.results.map((r) => (r.season === 22 && r.rank === 1 ? { ...r, team } : r)),
    }),
  };
}
