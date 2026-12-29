// What every step of the browser test shares: the built site, served; a browser context that notes
// every problem; and the checks of a page.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { project } from '../../scripts/project.ts';
import { startApi } from './api.mjs';

export const { version, homepage, api: API } = project();

export const DESKTOP = { viewport: { width: 1280, height: 800 }, locale: 'he-IL' };
export const PHONE = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  locale: 'he-IL',
};
/** A broken step fails in seconds, not after Playwright's half-minute wait. */
export const PATIENCE_MS = 15_000;

/** Serves the build and opens the browser. `problems` is what must stay empty. */
export async function start() {
  const server = await preview({ preview: { port: 0 }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  // The server of every step that changes nothing on it.
  const api = await startApi(url);
  // The contexts whose requests are not answered here find no server at all, never the real one.
  const browser = await chromium.launch({
    args: ['--no-proxy-server', `--host-resolver-rules=MAP ${new URL(API).hostname} 127.0.0.1:9`],
  });
  const problems = [];

  // `expected`: what the browser may complain of, where a step provokes it.
  const open = async (options, tag, server = api, expected = /^$/) => {
    const context = await browser.newContext({ acceptDownloads: true, ...options });
    context.setDefaultTimeout(PATIENCE_MS);
    await context.route(
      (target) => target.hostname !== 'localhost',
      (route) => {
        problems.push(`${tag}: request to another host ${route.request().url()}`);
        return route.abort();
      },
    );
    await context.route(`${API}/**`, server.answer);
    // Anything the Content Security Policy blocks is a bug.
    await context.exposeFunction('__cspViolation', (what) =>
      problems.push(`${tag}: blocked by the CSP: ${what}`),
    );
    await context.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (e) =>
        window.__cspViolation(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile ?? ''}`),
      ),
    );
    // The tour opens over a first visit; it has a step of its own.
    await context.addInitScript(() => localStorage.setItem('fantazy-statistics:tour', 'true'));
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(`${tag}: ${error.message}`));
    page.on(
      'console',
      (m) =>
        m.type() === 'error' &&
        !expected.test(m.text()) &&
        problems.push(`${tag}: console ${m.text()}`),
    );
    return { context, page };
  };

  const close = async () => {
    await browser.close();
    await new Promise((resolve) => server.httpServer.close(resolve));
  };
  return { url, api, browser, open, problems, close };
}

export async function noOverflow(page, where) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(extra <= 0, `${where}: the page is ${extra}px wider than the screen`);
}

/** Every picture on the page has loaded: a wrong path would leave a hole, not an error. */
export async function noBrokenPictures(page, where) {
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  const broken = await page.evaluate(() =>
    [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src),
  );
  assert.deepEqual(broken, [], `${where}: every picture loads`);
}

/** The page has stopped scrolling; where it is. */
export const settled = (page) =>
  page.evaluate(async () => {
    for (let still = 0, last = -1; still < 5; last = window.scrollY) {
      still = window.scrollY === last ? still + 1 : 0;
      await new Promise(requestAnimationFrame);
    }
    return window.scrollY;
  });

/** Waits until a trophy, by the element that holds it, begins to turn or is at rest again. */
export const untilTurning = (page, box, yes) =>
  page.waitForFunction(([el, on]) => el.hasAttribute('data-turning') === on, [box, yes]);

/** Fingers on the screen: `send('touchMove', [{ x, y }])`, and none for the last one lifted. */
export async function fingers(page) {
  const session = await page.context().newCDPSession(page);
  return (type, touchPoints = []) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints });
}

/** The file that pressing something saves. */
export async function saved(page, press) {
  const [file] = await Promise.all([page.waitForEvent('download'), press()]);
  return readFile(await file.path());
}

/** To look at the screens: SHOTS=<folder> npm run e2e */
export const shot = async (page, name) => {
  const { SHOTS } = process.env;
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};
