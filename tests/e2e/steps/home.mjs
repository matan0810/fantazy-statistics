// The home page on a desktop: the opening picture, the champions and the legends; what a chat shows
// for the address, and the page about the site.

import assert from 'node:assert/strict';
import { DESKTOP, noBrokenPictures, saved, version } from '../lib.mjs';

export async function run({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'home');
  await page.goto(url);
  assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
  const policy = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  assert.match(policy ?? '', /default-src 'none'.*script-src 'self'/, 'the page carries its CSP');
  await page.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
  await page.getByRole('link', { name: `v${version}` }).waitFor();
  assert.match(page.url(), /#\/$/);
  await noBrokenPictures(page, 'home');
  const families = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  });
  for (const family of ['Title', 'Label', 'Text'])
    assert.ok(families.join().includes(`Hall ${family}`), `the ${family} typeface is in use`);
  step('desktop: home in Hebrew, right to left, with the version, typefaces and pictures');

  // What a chat shows for the site's link, and the credits its fonts and drawings require.
  for (const key of ['og:url', 'og:title', 'og:description', 'og:image:width', 'og:image:height'])
    assert.equal(await page.locator(`meta[property="${key}"][content]`).count(), 1, key);
  assert.equal(await page.locator('meta[name="twitter:card"]').count(), 1);
  assert.equal(await page.locator('head > title').count(), 1);
  const card = await page.locator('meta[property="og:image"]').getAttribute('content');
  assert.match(card ?? '', /^https:\/\/pantheon\.mey-apps\.workers\.dev\//);
  const cardFile = await page.request.get(url + new URL(card ?? '').pathname.slice(1));
  assert.equal(cardFile.headers()['content-type'], 'image/jpeg');
  assert.ok((await cardFile.body()).length < 300_000, 'light enough for a WhatsApp preview');
  await page.getByRole('link', { name: `v${version}` }).click();
  await page.getByRole('heading', { level: 1, name: 'אודות' }).waitFor();
  const save = async (kind) =>
    (await saved(page, () => page.getByRole('button', { name: kind }).click())).toString('utf8');
  const data = JSON.parse(await save('JSON'));
  assert.equal(data.seasons.flatMap((s) => s.results).length, 101, 'every result there is');
  const book = await save('אקסל');
  assert.ok(book.startsWith('PK') && book.includes('rightToLeft="1"'), 'a right-to-left book');
  assert.equal(book.split('<row ').length - 1, 101 + 1 + data.players.length + 1);
  const licences = await page.getByRole('link', { name: 'רישיונות' }).getAttribute('href');
  const text = await (await page.request.get(new URL(licences ?? '', url).href)).text();
  assert.match(text, /game-icons\.net[\s\S]*GNU GENERAL PUBLIC LICENSE[\s\S]*SIL OPEN FONT/);
  step('desktop: the link card is served; the page about the site has the data and licences');

  await page.getByRole('navigation').getByRole('link', { name: 'בית' }).click();
  await page.getByRole('region', { name: 'האלופים המכהנים' }).waitFor();

  assert.equal(
    await page
      .getByRole('region', { name: 'האלופים המכהנים' })
      .locator('a[href^="#/season/"]')
      .filter({ hasText: /אלופות|מונדיאל|יורו|ליגת העל/ })
      .count(),
    4,
  );
  const legends = page
    .locator('#medals-title')
    .locator('xpath=ancestor::section')
    .locator('tbody tr');
  assert.ok((await legends.count()) >= 8, 'the whole table, not only the top three');
  assert.match(await legends.first().innerText(), /מתן/, 'the leader comes first');
  step('desktop: four reigning champions and the legends table');

  // a mouse over a trophy of the opening picture turns it and names its holder, and stays so
  // on the way to the name; a press opens the season
  const trophy = page
    .getByRole('group', { name: 'הגביעים' })
    .getByRole('link', { name: 'מונדיאל', exact: true });
  await trophy.hover();
  const holder = page.getByRole('link', { name: /אלוף מונדיאל 2026/ }).first();
  await holder.waitFor();
  assert.match(await holder.innerText(), /מתן/);
  const heroTurning = (yes) =>
    page.waitForFunction(
      ([el, wanted]) => el?.parentElement?.hasAttribute('data-turning') === wanted,
      [heroTrophy, yes],
    );
  const heroTrophy = await trophy.elementHandle();
  await heroTurning(true);
  await heroTurning(false);
  await holder.hover();
  assert.match(await holder.innerText(), /מתן/, 'the name stays when the mouse goes to it');
  await trophy.click();
  await page.getByRole('dialog', { name: 'מונדיאל 2026' }).waitFor();
  await page.keyboard.press('Escape');
  step('desktop: a trophy in the picture turns under the mouse and says who holds it');

  // what can be pressed says so: an arrow on every line, and light where the pointer is
  assert.equal(await legends.locator('.go').count(), await legends.count(), 'an arrow on each row');
  const cup = page.getByRole('region', { name: 'האלופים המכהנים' }).locator('a.shine').first();
  await cup.hover();
  await page.waitForFunction(
    (el) =>
      el?.style.getPropertyValue('--light-x') !== '' &&
      getComputedStyle(el.querySelector('.metal') ?? el).transform !== 'none',
    await cup.elementHandle(),
  );
  // Dragged aside it turns, which is not a press; let go, it comes back to rest.
  const metal = cup.locator('.metal');
  const trophyBox = await metal.elementHandle();
  const turning = (yes) =>
    page.waitForFunction(
      ([el, wanted]) => el?.hasAttribute('data-turning') === wanted,
      [trophyBox, yes],
    );
  await turning(true); // by itself, once, as it comes into view
  await turning(false);
  const box = await metal.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + 60, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 84, { steps: 5 });
  await turning(true);
  await page.mouse.up();
  await turning(false);
  assert.equal(await page.getByRole('dialog').count(), 0, 'turning it opens nothing');
  // Caught while it is still turning too, when the browser would rather drag the link away.
  await page.evaluate(() => {
    window.carried = 0;
    window.addEventListener('dragstart', (e) =>
      setTimeout(() => (window.carried += e.defaultPrevented ? 0 : 1)),
    );
  });
  await page.mouse.move(box.x + 60, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 82, { steps: 10 });
  await page.mouse.up();
  await turning(true);
  await page.mouse.move(box.x + 60, box.y + 120);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 122, { steps: 50 });
  await turning(true);
  await page.mouse.up();
  await turning(false);
  assert.equal(await page.evaluate(() => window.carried), 0, 'the link is not dragged away');
  step('desktop: rows carry an arrow, and a trophy turns to the pointer and catches light');
  await context.close();
}
