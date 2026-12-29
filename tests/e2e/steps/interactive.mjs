// The parts of the site to play with: the duel, the quiz, the history of the medal table, the
// podium's ceremony and the card to brag with.

import assert from 'node:assert/strict';
import { DESKTOP, noOverflow, PHONE, saved, untilTurning } from '../lib.mjs';

export async function run(site) {
  await Promise.all([desktop(site), ...['he-IL', 'en-US'].map((locale) => phone(site, locale))]);
}

async function desktop({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'interactive');

  // ---- the duel, from a player's page
  await page.goto(`${url}#/player/4/rivals`);
  await page.getByRole('region', { name: 'היריבים' }).getByRole('link').first().click();
  await page.waitForURL(/#\/duel\/4\/2$/);
  await page.getByRole('heading', { level: 1, name: 'מתן מול נתי' }).waitFor();
  const meetings = page.getByRole('region', { name: 'המפגשים' }).getByRole('listitem');
  assert.equal(await meetings.count(), 6, 'the latest few first');
  await page.getByRole('button', { name: 'כל 22 המפגשים' }).click();
  assert.equal(await meetings.count(), 22, 'a line for every season they shared');
  const pick = async (player) => {
    await page.getByRole('button', { name: /^השחקן השני/ }).click();
    const choice = page.getByRole('dialog').getByRole('button', { name: player, exact: true });
    await choice.click();
  };
  await pick('גבי');
  await page.getByRole('heading', { level: 1, name: 'מתן מול גבי' }).waitFor();
  assert.match(page.url(), /#\/duel\/4\/1$/, 'the choice is in the address');
  await pick('מתן');
  await page.getByRole('heading', { level: 1, name: 'גבי מול מתן' }).waitFor();
  await meetings.first().getByRole('link').click();
  await page.getByRole('link', { name: 'לעונה המלאה' }).click();
  await page.waitForURL(/#\/season\/\d+$/);
  await page.goBack();
  await page.getByRole('heading', { level: 1, name: 'גבי מול מתן' }).waitFor();
  step('interactive: a duel opens from a player, either side can be changed, and it is shareable');

  // ---- the quiz, from the players
  await page.goto(`${url}#/players`);
  await page.getByRole('link', { name: /של מי הקבוצה/ }).click();
  await page.waitForURL(/#\/quiz$/);
  const names = new Set();
  let right = 0;
  for (let i = 1; i <= 10; i++) {
    await page.getByText(`שאלה ${i} מתוך 10`).waitFor();
    names.add(await page.locator('main p[dir="auto"]').innerText());
    await page.locator('main button[aria-disabled="false"]').first().click();
    if (await page.getByText('נכון!').count()) right++;
    assert.equal(await page.locator('main button[data-state="right"]').count(), 1);
    // the next question is a key away
    await page.keyboard.press('Enter');
  }
  assert.equal(names.size, 10, 'ten different names');
  await page.getByText(`${right} מתוך 10`).waitFor();
  await page.getByRole('button', { name: 'סיבוב נוסף' }).click();
  await page.getByText('שאלה 1 מתוך 10').waitFor();
  step('interactive: a round of the quiz, counted right, and another one');

  // ---- a trophy of the opening picture, dragged and then opened with the keyboard
  await page.goto(url);
  const trophy = page
    .getByRole('group', { name: 'הגביעים' })
    .getByRole('link', { name: 'מונדיאל', exact: true });
  await trophy.hover();
  const spot = await trophy.boundingBox();
  assert.ok(spot);
  const box = await trophy.evaluateHandle((el) => el.parentElement);
  const turning = (yes) => untilTurning(page, box, yes);
  await turning(true);
  await turning(false);
  await page.mouse.move(spot.x + 20, spot.y + spot.height / 2);
  await page.mouse.down();
  await page.mouse.move(spot.x + 90, spot.y + spot.height / 2, { steps: 5 });
  await page.mouse.up();
  await turning(false);
  assert.equal(await page.getByRole('dialog').count(), 0, 'a turn opens nothing');
  await trophy.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('dialog', { name: 'מונדיאל 2026' }).waitFor();
  await page.keyboard.press('Escape');
  // Closing it is a step back, which has to end before going anywhere else.
  await page.waitForFunction(() => !window.history.state?.peek);
  step('interactive: a trophy that was turned by hand still opens with a key');

  // ---- the medal table through the years
  await page.goto(url);
  const legends = page.getByRole('region', { name: 'האגדות', exact: true });
  const today = await legends.locator('tbody').innerText();
  assert.equal(await page.getByRole('slider').count(), 0, 'nothing to move by mistake');
  await legends.getByRole('button', { name: /איך הגענו לכאן/ }).click();
  const film = page.getByRole('dialog', { name: 'איך הגענו לכאן?' });
  const line = film.getByRole('slider');
  await film.getByRole('button', { name: 'עצירה' }).click();
  await line.press('Home');
  await film.getByText('15/16').waitFor();
  assert.equal(await film.locator('tr[data-champion]').count(), 1, 'the champion is lit');
  assert.ok((await film.locator('tr[data-waiting]').count()) > 2, 'the rest are yet to come');
  assert.equal(await film.locator('table a').count(), 0, 'a film is only to look at');
  await film.getByRole('button', { name: 'ניגון ההיסטוריה' }).click();
  await film.getByText('16/17').waitFor();
  await film.getByRole('button', { name: 'עצירה' }).click();
  await line.press('End');
  const words = (text) => text.trim().split(/\s+/).join(' ');
  await film.getByText('2026', { exact: true }).waitFor();
  assert.equal(words(await film.locator('tbody').innerText()), words(today), "it ends at today's");
  await film.getByRole('button', { name: 'סגירה' }).click();
  await film.waitFor({ state: 'detached' });
  assert.equal(await legends.locator('tbody').innerText(), today, 'the table itself never moved');
  step('interactive: the film of the medal table plays from the first season and ends as today');

  // ---- the ceremony: once for the newest season, and on request
  const podium = page.getByRole('group', { name: 'פודיום' });
  const revealing = page.locator('[role="group"][data-revealing]');
  await page.goto(`${url}#/season/22`);
  await podium.waitFor();
  assert.equal(await revealing.count(), 0, 'an old season just opens');
  await page.goto(`${url}#/season/23`);
  await revealing.waitFor();
  const told = page.locator('main ul [aria-pressed="true"] > span').last();
  assert.equal(
    await told.evaluate((el) => getComputedStyle(el).opacity),
    '0',
    'not told beside it',
  );
  await page.keyboard.press('Shift');
  await revealing.waitFor({ state: 'detached' });
  await page.reload();
  await podium.waitFor();
  assert.equal(await revealing.count(), 0, 'and only the first time');
  await page.getByRole('button', { name: 'חשיפת הפודיום' }).click();
  await revealing.waitFor();
  await revealing.waitFor({ state: 'detached' });
  step('interactive: the newest podium is revealed once, a key skips it, a button repeats it');

  // ---- the card
  await page.goto(`${url}#/player/4`);
  await page.getByRole('button', { name: 'כרטיס להשוויץ' }).click();
  await page.locator('canvas[data-ready]').waitFor();
  const card = await saved(page, () =>
    page.getByRole('dialog').getByRole('button', { name: 'הורדה' }).click(),
  );
  assert.equal(card.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([card.readUInt32BE(16), card.readUInt32BE(20)], [1080, 1350]);
  assert.ok(card.length > 100_000, 'the medal and the trophies are on it');
  step('interactive: the card to brag with is drawn and saved');
  await context.close();
}

async function phone({ url, open, step }, locale) {
  const { context, page } = await open({ ...PHONE, locale }, `interactive phone ${locale}`);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 700 });
    for (const hash of ['', '#/duel/4/2', '#/duel/8/9', '#/quiz', '#/season/23']) {
      await page.goto(url + hash);
      await page.locator('h1').first().waitFor();
      await noOverflow(page, `${locale} ${width} ${hash || 'home'}`);
    }
  }
  await context.close();
  step(`interactive phone ${locale}: the duel, the quiz and the history fit the width`);
}
