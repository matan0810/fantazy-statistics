// A screen that fails says so and leads home, and the site goes on.
import assert from 'node:assert/strict';

// The server is told of it, and of nothing about who met it.
export async function crash({ url, open, step, api }) {
  const { context, page } = await open({ locale: 'he-IL' }, 'crash', undefined, /e2e crash/);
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
