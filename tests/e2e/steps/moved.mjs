// The site's first address, on GitHub Pages: everyone who comes there, by a link or with a copy
// saved on their device, ends up on the same screen at the new one.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { PATIENCE_MS } from '../lib.mjs';

const ROOT = new URL('../../../', import.meta.url);
const OLD = '/fantazy-statistics/';
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
const { homepage } = JSON.parse(await readFile(new URL('package.json', ROOT)));

// The site as it was there: a page its service worker takes for the real one.
const OLD_PAGE = `<!doctype html><title>old</title><div id="root">old site</div>
<script type="module" src="${OLD}assets/old.js"></script>`;
const OLD_SCRIPT = `await navigator.serviceWorker.register('${OLD}sw.js');`;

export async function run({ browser, step }) {
  let hasMoved = false;
  const file = async (path) => {
    if (hasMoved)
      // GitHub Pages answers an address it does not have with 404.html, the same page.
      return readFile(new URL(`hosting/moved/${path || 'index.html'}`, ROOT)).catch(() =>
        readFile(new URL('hosting/moved/index.html', ROOT)),
      );
    if (!path) return OLD_PAGE;
    if (path === 'assets/old.js') return OLD_SCRIPT;
    return readFile(new URL(`dist/${path}`, ROOT));
  };
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname.slice(OLD.length);
    file(path).then(
      (body) => {
        response.setHeader('Content-Type', TYPES[extname(path)] ?? 'text/html');
        response.end(body);
      },
      () => response.writeHead(404).end(),
    );
  });
  await new Promise((done) => server.listen(0, 'localhost', done));
  const old = `http://localhost:${server.address().port}${OLD}`;

  const context = await browser.newContext();
  context.setDefaultTimeout(PATIENCE_MS);
  await context.route(`${homepage}/**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>new site</h1>' }),
  );
  const page = await context.newPage();
  await page.goto(old);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    localStorage.setItem('hall-of-fame:account', '"token"');
    localStorage.setItem('another-site', 'kept');
    await caches.open('another-site');
  });
  await page.reload();
  await page.getByText('old site').waitFor();

  hasMoved = true;
  await page.goto('about:blank');
  // The old copy may still open here; its service worker is replaced and sends the page on.
  await page.goto(`${old}#/season/22`).catch(() => undefined);
  await page.waitForURL(`${homepage}/#/season/22`);
  step('moved: a device with a saved copy of the old address goes on to the new one');

  const other = await context.newPage();
  await other.goto(`${old}licenses.txt`).catch(() => undefined);
  await other.waitForURL(`${homepage}/`);
  await other.goto(`${old}#/join/4/code`).catch(() => undefined);
  await other.waitForURL(`${homepage}/#/join/4/code`);

  // What is left on the old origin, seen from a page of it that leads nowhere.
  await context.route('**/still', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>still</p>' }),
  );
  await other.goto(`${old}still`);
  const left = await other.evaluate(async () => ({
    workers: (await navigator.serviceWorker.getRegistrations()).length,
    copies: await caches.keys(),
    saved: Object.keys(localStorage),
  }));
  assert.deepEqual(left, { workers: 0, copies: ['another-site'], saved: ['another-site'] });
  step('moved: old links keep their screen; only the other sites on that origin keep their data');

  await context.close();
  await new Promise((done) => server.close(done));
}
