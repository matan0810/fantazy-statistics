// With no connection the site opens from the copy on the device, pictures and fonts included.

import assert from 'node:assert/strict';
import { noBrokenPictures } from '../lib.mjs';

export async function run({ url, api, browser, problems, step }) {
  // A context of its own: request interception would bypass the service worker.
  const offline = await browser.newContext({ locale: 'en-US' });
  const off = await offline.newPage();
  off.on('pageerror', (error) => problems.push(`offline: ${error.message}`));
  await off.goto(url);
  await off.evaluate(() => navigator.serviceWorker.ready);
  await off.reload();
  await off.waitForFunction(() => navigator.serviceWorker.controller !== null);
  // What the server sent before the connection was lost: the league with one name changed.
  await off.evaluate(async (league) => {
    localStorage.setItem('fantazy-statistics:league', JSON.stringify(league));
  }, api.changed('Offline Tank'));
  // Players change their medals: one not seen before is saved when it is first shown.
  await off.reload();
  await off.waitForFunction(async () => {
    const shown = [...document.querySelectorAll('img[src*="/medals/"]')].map((img) => img.src);
    const saved = await Promise.all(shown.map((src) => caches.match(src)));
    return shown.length >= 9 && saved.every(Boolean);
  });
  await offline.setOffline(true);
  await off.reload();
  await off.getByRole('heading', { level: 1, name: 'Hall of Fame' }).waitFor();
  const fonts = await off.evaluate(async () => {
    const faces = await document.fonts.load('16px "Hall Title"', 'אבג');
    const saved = await (await caches.open('hall-of-fame-v2')).keys();
    return { loaded: faces.length, saved: saved.filter((r) => r.url.endsWith('.woff2')).length };
  });
  assert.ok(fonts.loaded > 0 && fonts.saved > 0, `fonts work offline: ${JSON.stringify(fonts)}`);
  // Screens never opened while online have their pictures too.
  for (const hash of [
    '',
    '#/season/22',
    '#/season/17',
    '#/seasons',
    '#/players',
    '#/player/4',
    '#/records',
    '#/duel/4/2',
  ]) {
    await off.goto(url + hash);
    await off.locator('h1').first().waitFor();
    await noBrokenPictures(off, `offline ${hash || 'home'}`);
    if (hash === '#/season/22') await off.getByText('Offline Tank').first().waitFor();
  }
  await offline.close();
  step('offline: opens from the saved copy, fonts and pictures included');
}
