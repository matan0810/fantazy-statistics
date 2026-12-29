// Service worker: keeps a copy of the site on the device, so it opens at once and works
// with no connection. It also lets the browser offer "install app" (no button of ours).
//
// - The page itself is taken from the network when it answers within 2.5 seconds, so a
//   release shows on the next visit; otherwise the saved copy is used.
// - Files in assets/ carry a hash of their content in the name and never change, so the
//   saved copy is always right. Proofs, players' medals and turning trophies are saved the
//   first time they are seen, and never asked for again: a redrawn one needs a new name.
// - A page is saved only if it really is the site (it has the app's root element and
//   script), so an error page from the host never replaces it.

// Every copy this site ever saved is named so. The account's other sites share the origin,
// and with it the list of copies: theirs are never searched or deleted.
const OURS = 'hall-of-fame-';
const CACHE = `${OURS}v2`;
const SCOPE = new URL(self.registration.scope).pathname; // normally /
const PAGE = SCOPE;
const EXTRAS = [
  'favicon.svg',
  'look.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
].map((file) => SCOPE + file);
// Saved the first time they are seen: most visitors see few of them.
const KEPT = ['proofs/', 'medals/', 'spins/'];
const PAGE_WAIT_MS = 2500;
// Servers mark files as varying by headers such as Origin or Accept-Encoding, which differ
// between how a file was saved and how the page asks for it (a module script sends an
// Origin). The saved files never change, so the stored copy is always right.
const MATCH = { ignoreVary: true };

function assetsOf(html) {
  const pattern = new RegExp(`(?:src|href)="(${SCOPE}assets/[^"]+)"`, 'g');
  return [...html.matchAll(pattern)].map((m) => m[1]);
}

// Fonts a stylesheet points at and pictures a script names, so the saved copy keeps its
// look offline.
function filesNamedIn(source) {
  const pattern = new RegExp(`${SCOPE}assets/[\\w.-]+\\.(?:woff2|webp)`, 'g');
  return [...new Set(source.match(pattern))];
}

function isSitePage(html) {
  return html.includes('<div id="root">') && assetsOf(html).length > 0;
}

// Save a fresh page with everything it needs, and drop assets no page uses any more.
async function savePage(response, html) {
  const cache = await caches.open(CACHE);
  // A saved asset never changes, so only the ones not here yet are fetched.
  const saveMissing = async (files) => {
    const have = await Promise.all(files.map((file) => cache.match(file, MATCH)));
    await cache.addAll(files.filter((_, i) => !have[i]));
  };
  const assets = [...new Set(assetsOf(html))];
  await Promise.all([cache.addAll(EXTRAS), saveMissing(assets)]);
  for (const source of assets.filter((a) => /\.(?:css|js)$/.test(a))) {
    const saved = await cache.match(source, MATCH);
    const named = saved ? filesNamedIn(await saved.text()) : [];
    const extra = named.filter((file) => !assets.includes(file));
    await saveMissing(extra);
    assets.push(...extra);
  }
  await cache.put(PAGE, response);
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    if (path.startsWith(`${SCOPE}assets/`) && !assets.includes(path)) await cache.delete(request);
  }
}

function fetchPage() {
  const network = fetch(PAGE, { cache: 'no-store' });
  const saved = network.then(async (response) => {
    const html = response.ok ? await response.clone().text() : '';
    if (!isSitePage(html)) throw new Error('not the site page');
    await savePage(response.clone(), html);
    return response;
  });
  return { network, saved };
}

const savedCopy = async (request) => (await caches.open(CACHE)).match(request, MATCH);

// The fresh page if it comes in time, the saved one otherwise. A fresh one that comes later is still
// saved, for the next visit: the browser is asked to keep the worker running until then.
async function page(event) {
  const { network, saved: fresh } = fetchPage();
  event.waitUntil(fresh.catch(() => undefined));
  const saved = await savedCopy(PAGE);
  if (!saved) return fresh.catch(() => network);
  const late = new Promise((resolve) => setTimeout(() => resolve(saved), PAGE_WAIT_MS));
  return Promise.race([fresh.catch(() => saved), late]);
}

async function savedFirst(request, keep) {
  const hit = await savedCopy(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (keep && response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(fetchPage().saved.then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((n) => n.startsWith(OURS) && n !== CACHE))
      .then((old) => Promise.all(old.map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname === PAGE) event.respondWith(page(event));
  else if (url.pathname.startsWith(`${SCOPE}assets/`) || EXTRAS.includes(url.pathname))
    event.respondWith(savedFirst(request, false));
  else if (KEPT.some((folder) => url.pathname.startsWith(SCOPE + folder)))
    event.respondWith(savedFirst(request, true));
});
