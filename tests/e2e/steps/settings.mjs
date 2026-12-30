// The look, the colour, the guide and the language: chosen, shown at once and remembered.

import assert from 'node:assert/strict';
import { DESKTOP } from '../lib.mjs';

export async function run({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'settings');
  // The light look is everyone's first; the dark one is chosen in the menu and remembered,
  // from before the page is drawn.
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto(`${url}#/player/4`);
  const picture = page.locator('main .metal img').first();
  assert.equal(await paper(), 'rgb(246, 242, 233)');
  const inDaylight = await picture.getAttribute('src');
  const menu = page.getByRole('dialog', { name: /תפריט|Menu/ });
  const settings = async () => {
    await page.getByRole('button', { name: 'תפריט' }).click();
    await menu.getByRole('link', { name: 'הגדרות' }).click();
    await page.getByRole('heading', { level: 1, name: 'הגדרות' }).waitFor();
  };
  await settings();
  await page.getByRole('button', { name: 'כהה' }).click();
  assert.equal(await paper(), 'rgb(9, 9, 9)');
  await page.goto(`${url}#/player/4`);
  assert.notEqual(await picture.getAttribute('src'), inDaylight, 'the pictures follow the look');
  assert.equal(
    await page.locator('meta[name="theme-color"]').getAttribute('content'),
    '#090909',
    'and so do the browser bars',
  );
  await page.reload({ waitUntil: 'commit' });
  await page.waitForFunction(() => document.body);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.look), 'dark');
  await settings();
  await page.getByRole('button', { name: 'בהיר' }).click();
  assert.equal(await paper(), 'rgb(246, 242, 233)');
  step('desktop: light at first, dark by choice, remembered');

  // The colour is a choice of its own, in either look, and is there before the page is drawn.
  const accent = (name) =>
    page.getByRole('group', { name: 'צבע', exact: true }).getByRole('button', { name });
  await accent('כחול').click();
  assert.equal(await paper(), 'rgb(241, 243, 247)');
  await page.reload({ waitUntil: 'commit' });
  await page.waitForFunction(() => document.body);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.colour), 'blue');
  await accent('כחול').and(page.locator('[aria-pressed="true"]')).waitFor();
  await accent('זהב').click();
  assert.equal(await paper(), 'rgb(246, 242, 233)');
  step('desktop: the site in another colour, remembered');

  await page.getByRole('button', { name: 'תפריט' }).click();
  assert.deepEqual(
    await menu.locator('a, button').allInnerTexts(),
    ['התחברות', 'הגדרות'],
    'what is about the site is in the settings alone',
  );
  await page.keyboard.press('Escape');
  const main = page.getByRole('main');
  assert.equal(
    await main.getByRole('link', { name: 'פרטיות' }).getAttribute('href'),
    'https://matan0810.github.io/privacy.html',
  );
  const privacy = page.getByRole('link', { name: 'פרטיות' });
  assert.equal(await privacy.count(), 1, 'privacy is on a page once');
  await main.getByRole('link', { name: 'אודות' }).click();
  await page.getByRole('heading', { level: 1, name: 'אודות' }).waitFor();
  assert.equal(await privacy.count(), 1, 'in About too');
  await settings();
  await main.getByRole('link', { name: 'מדריך' }).click();
  const tour = page.getByRole('dialog', { name: 'מדריך' });
  await tour.getByRole('heading', { name: 'מי מחזיק בגביע' }).waitFor();
  await page.keyboard.press('Escape');
  await page.waitForURL(/#\/$/);
  await tour.waitFor({ state: 'detached' });
  await settings();
  step('desktop: the guide, About and privacy are in the settings, and Esc leaves it');
  await page.getByRole('group', { name: 'שפה' }).getByRole('button', { name: 'English' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dir), 'ltr');
  await page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor();
  await page.goto(`${url}#/records`);
  await page.getByRole('heading', { level: 1, name: 'Records' }).waitFor();
  await page.reload();
  await page.getByRole('heading', { level: 1, name: 'Records' }).waitFor();
  step('desktop: English, left to right, remembered after a reload');
  await context.close();
}
