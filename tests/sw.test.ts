// The service worker (public/sw.js), run in a sandbox with a fake network and a fake
// cache, so its choices can be checked without a browser.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://site.test';
const SCOPE = '/';
const SOURCE = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const EXTRAS = [
  'favicon.svg',
  'look.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
].map((f) => SCOPE + f);

const sitePage = (asset: string) =>
  `<!doctype html><html><head><script type="module" crossorigin src="${SCOPE}assets/${asset}.js"></script></head><body><div id="root"></div></body></html>`;
const ERROR_PAGE = '<!doctype html><html><body><h1>Site not found</h1></body></html>';

type Handler = (event: Record<string, unknown>) => void;
type Req = string | { url: string };

function sandbox(names = ['hall-of-fame-v2']) {
  const routes = new Map<string, string>();
  const store = new Map<string, Response>();
  const handlers: Record<string, Handler> = {};
  const abs = (r: Req) => new URL(typeof r === 'string' ? r : r.url, ORIGIN).href;
  const fetched: string[] = [];
  let network = Promise.resolve();
  const fetch = async (r: Req) => {
    fetched.push(new URL(abs(r)).pathname);
    await network;
    const body = routes.get(new URL(abs(r)).pathname);
    if (body === undefined) throw new TypeError('network down');
    return new Response(body, { status: 200 });
  };
  const cache = {
    put: async (r: Req, res: Response) => void store.set(abs(r), res),
    addAll: async (list: string[]) => {
      for (const r of list) store.set(abs(r), await fetch(r));
    },
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (r: Req) => store.delete(abs(r)),
    match: async (r: Req) => store.get(abs(r))?.clone(),
  };
  const caches = {
    open: async () => cache,
    keys: async () => [...names],
    delete: async (name: string) => names.splice(names.indexOf(name), 1).length > 0,
    // Searching every cache of the origin would find another site's files.
    match: async () => new Response('from another site'),
  };
  const self = {
    location: new URL(ORIGIN),
    registration: { scope: ORIGIN + SCOPE },
    addEventListener: (type: string, fn: Handler) => (handlers[type] = fn),
    skipWaiting: () => undefined,
    clients: { claim: async () => undefined },
  };
  vm.runInNewContext(SOURCE, { self, caches, fetch, URL, Response, RegExp, setTimeout, Promise });
  for (const path of EXTRAS) routes.set(path, 'file');

  const respond = async (path: string, mode: string) => {
    let answer: Promise<Response> | undefined;
    const background: Promise<unknown>[] = [];
    handlers.fetch?.({
      request: { method: 'GET', url: path.startsWith('http') ? path : ORIGIN + path, mode },
      respondWith: (p: Promise<Response>) => (answer = p),
      waitUntil: (p: Promise<unknown>) => background.push(p),
    });
    if (!answer) return undefined;
    const res = await answer;
    await Promise.all(background);
    return res.text();
  };

  return {
    routes,
    fetched,
    /** Holds every answer of the network back, until what it returns is called. */
    slow() {
      let arrive = (): void => undefined;
      network = new Promise((resolve) => (arrive = resolve));
      return () => arrive();
    },
    stored: () => [...store.keys()].map((u) => new URL(u).pathname).sort(),
    install() {
      let done: Promise<unknown> = Promise.resolve();
      handlers.install?.({ waitUntil: (p: Promise<unknown>) => (done = p) });
      return done;
    },
    async activate() {
      let done: Promise<unknown> = Promise.resolve();
      handlers.activate?.({ waitUntil: (p: Promise<unknown>) => (done = p) });
      await done;
      return names;
    },
    open: (path = SCOPE) => respond(path, 'navigate'),
    get: (path: string) => respond(path, 'no-cors'),
  };
}

describe('service worker', () => {
  it('installing saves the page, its script and the icons', async () => {
    const sw = sandbox();
    sw.routes.set(SCOPE, sitePage('one'));
    sw.routes.set(`${SCOPE}assets/one.js`, 'code');
    await sw.install();
    expect(sw.stored()).toEqual([SCOPE, `${SCOPE}assets/one.js`, ...EXTRAS].sort());
  });

  it('also saves the fonts the stylesheet uses, and drops them with an old release', async () => {
    const sw = sandbox();
    const page = sitePage('one').replace(
      '</head>',
      `<link rel="stylesheet" href="${SCOPE}assets/one.css"></head>`,
    );
    sw.routes.set(SCOPE, page);
    sw.routes.set(`${SCOPE}assets/one.js`, 'code');
    sw.routes.set(
      `${SCOPE}assets/one.css`,
      `@font-face{src:url(${SCOPE}assets/font-a.woff2) format("woff2")}`,
    );
    sw.routes.set(`${SCOPE}assets/font-a.woff2`, 'font');
    await sw.install();
    expect(sw.stored()).toContain(`${SCOPE}assets/font-a.woff2`);
    sw.routes.set(SCOPE, sitePage('two'));
    sw.routes.set(`${SCOPE}assets/two.js`, 'new');
    await sw.open();
    expect(sw.stored()).not.toContain(`${SCOPE}assets/font-a.woff2`);
  });

  it('saves the pictures the script names, and fetches each only once', async () => {
    const sw = sandbox();
    const picture = `${SCOPE}assets/hero-a1_b-2.webp`;
    sw.routes.set(SCOPE, sitePage('one'));
    sw.routes.set(`${SCOPE}assets/one.js`, `const hero="${picture}",other='/elsewhere/x.webp'`);
    sw.routes.set(picture, 'picture');
    await sw.install();
    expect(sw.stored()).toContain(picture);
    await sw.open();
    await sw.open();
    expect(sw.fetched.filter((f) => f === picture)).toHaveLength(1);
    sw.routes.clear();
    expect(await sw.get(picture)).toBe('picture');
  });

  it('leaves other pages of the site, such as the licences, to the network', async () => {
    const sw = sandbox();
    sw.routes.set(SCOPE, sitePage('one'));
    sw.routes.set(`${SCOPE}assets/one.js`, 'code');
    await sw.install();
    expect(await sw.open(`${SCOPE}licenses.txt`)).toBeUndefined();
  });

  it('an error page from the host never replaces the saved site', async () => {
    const sw = sandbox();
    sw.routes.set(SCOPE, sitePage('one'));
    sw.routes.set(`${SCOPE}assets/one.js`, 'code');
    await sw.install();
    sw.routes.set(SCOPE, ERROR_PAGE);
    expect(await sw.open()).toBe(sitePage('one'));
  });

  it('a new release replaces the page and drops the old script', async () => {
    const sw = sandbox();
    sw.routes.set(SCOPE, sitePage('one'));
    sw.routes.set(`${SCOPE}assets/one.js`, 'old');
    await sw.install();
    sw.routes.set(SCOPE, sitePage('two'));
    sw.routes.set(`${SCOPE}assets/two.js`, 'new');
    expect(await sw.open()).toBe(sitePage('two'));
    expect(sw.stored()).toContain(`${SCOPE}assets/two.js`);
    expect(sw.stored()).not.toContain(`${SCOPE}assets/one.js`);
  });

  it('on a slow network opens the saved copy, and saves the release that comes after it', async () => {
    vi.useFakeTimers();
    try {
      const sw = sandbox();
      sw.routes.set(SCOPE, sitePage('one'));
      sw.routes.set(`${SCOPE}assets/one.js`, 'old');
      await sw.install();
      sw.routes.set(SCOPE, sitePage('two'));
      sw.routes.set(`${SCOPE}assets/two.js`, 'new');
      const arrive = sw.slow();
      const opened = sw.open();
      await vi.advanceTimersByTimeAsync(2500);
      arrive();
      expect(await opened).toBe(sitePage('one'));
      expect(sw.stored()).toContain(`${SCOPE}assets/two.js`);
    } finally {
      vi.useRealTimers();
    }
  });

  it('with no network at all, the saved site opens', async () => {
    const sw = sandbox();
    sw.routes.set(SCOPE, sitePage('one'));
    sw.routes.set(`${SCOPE}assets/one.js`, 'code');
    await sw.install();
    sw.routes.clear();
    expect(await sw.open()).toBe(sitePage('one'));
  });

  it('keeps a proof screenshot once it has been seen', async () => {
    const sw = sandbox();
    sw.routes.set(`${SCOPE}proofs/a.png`, 'image');
    expect(await sw.get(`${SCOPE}proofs/a.png`)).toBe('image');
    sw.routes.clear();
    expect(await sw.get(`${SCOPE}proofs/a.png`)).toBe('image');
  });

  it("deletes its own old copies, and never another site's of the same origin", async () => {
    const sw = sandbox(['hall-of-fame-v1', 'hall-of-fame-v2', 'onair-v3', 'hall-of-fame']);
    expect(await sw.activate()).toEqual(['hall-of-fame-v2', 'onair-v3', 'hall-of-fame']);
  });

  it('leaves other sites alone', async () => {
    // the worker does not answer, so the browser fetches it as usual
    expect(await sandbox().get('https://fonts.example/font.woff2')).toBeUndefined();
  });
});
