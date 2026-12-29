// What fails says so, and the site goes on: a whole screen, or a part of one.
import assert from 'node:assert/strict';
import { startApi } from '../api.mjs';

export const run = (site) => Promise.all([screen(site), part(site)]);

// A screen that fails leads home. The server is told of it, and of nothing about who met it.
async function screen({ url, open, step }) {
  const api = await startApi(url);
  const { context, page } = await open({ locale: 'he-IL' }, 'crash', api, /e2e crash/);
  const told = [];
  page.on('request', (r) => r.url().endsWith('/errors') && told.push(r.postDataJSON()));
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => {
    // The settings draw a list of choices, and drawing it now throws.
    const { map } = Array.prototype;
    Array.prototype.map = function (...args) {
      if (this.some((item) => item?.value === 'dark')) throw new TypeError('e2e crash');
      return map.apply(this, args);
    };
    window.location.hash = '#/settings';
  });
  const answered = page.waitForResponse((r) => r.url().endsWith('/errors'));
  await page.getByRole('heading', { name: 'משהו השתבש' }).waitFor();
  assert.equal((await answered).status(), 204);
  const [row] = api.read('SELECT * FROM device_errors');
  assert.equal(row.message, 'TypeError: e2e crash');
  assert.equal(row.screen, 'settings');
  assert.equal(row.crash, 1);
  assert.match(row.browsers, /^Chrome \d+ · \w+$/);
  assert.deepEqual(
    Object.keys(told[0]).sort(),
    ['at', 'browser', 'crash', 'file', 'message', 'screen', 'version'],
    'these fields and no other',
  );
  await page.getByRole('button', { name: 'לדף הבית' }).click();
  await page.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
  // The same again, on this device and in this version: told once.
  await page.evaluate(() => (window.location.hash = '#/settings'));
  await page.getByRole('heading', { name: 'משהו השתבש' }).waitFor();
  await page.getByRole('button', { name: 'לדף הבית' }).click();
  await page.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
  assert.equal(told.length, 1);
  await context.close();
  step('a screen that fails says so, and the way home works');
}

// Whoever is signed in has an account in the settings, which is a file of its own. With no
// connection, or in a page left open over a release, the file does not come: the rest goes on.
async function part({ url, open, step }) {
  const { context, page } = await open(
    { locale: 'he-IL', serviceWorkers: 'block' },
    'a part that does not come',
    undefined,
    /ERR_FAILED|status of 401/, // the file held back, and the session, which is made up
  );
  await context.addInitScript(() =>
    localStorage.setItem('fantazy-statistics:account', JSON.stringify('a'.repeat(43))),
  );
  await context.route('**/assets/Account-*.js', (route) => route.abort());
  await page.goto(`${url}#/settings`);
  await page.getByText(/^אין חיבור לשרת/).waitFor();
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor();
  await context.close();
  step('the settings go on when the account in them cannot be loaded');
}
