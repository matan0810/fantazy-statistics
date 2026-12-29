// The seasons on a desktop: the room of the years, a season's page, its podium, proof and downloads.

import assert from 'node:assert/strict';
import { DESKTOP, noBrokenPictures, saved } from '../lib.mjs';

/** Something from the share menu, as the file it saves. */
const download = async (page, item) => {
  await page.getByRole('button', { name: 'שיתוף' }).click();
  return saved(page, () => page.getByRole('menuitem', { name: item }).click());
};

export async function run({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'seasons');
  await page.goto(url);
  await page.getByRole('navigation').getByRole('link', { name: 'עונות' }).click();
  await page.getByRole('heading', { level: 1, name: 'עונות' }).waitFor();
  const years = page.getByRole('list', { name: 'עונות' });
  assert.equal(await years.getByRole('button').count(), 11, 'every year is there');
  const podiumOf = (who) =>
    page.getByRole('group', { name: 'פודיום' }).getByRole('link', { name: who }).waitFor();
  await podiumOf(/גבי.*Shark Tank/s);
  // In Hebrew the years are at the left of the podium.
  const [list, stage] = await Promise.all([
    years.boundingBox(),
    page.getByRole('group', { name: 'פודיום' }).boundingBox(),
  ]);
  assert.ok(list && stage && list.x + list.width <= stage.x, 'the years are left of the podium');
  await years.getByRole('button', { name: '24/25 נתי' }).click();
  await podiumOf(/נתי.*Red'n'Gold/s);
  assert.match(page.url(), /#\/seasons\/ucl\/21$/, 'a year has its own address');
  await page.reload();
  await podiumOf(/נתי.*Red'n'Gold/s);
  await page.getByRole('button', { name: 'יורו' }).click();
  await page.waitForURL(/#\/seasons\/euro$/);
  await years.getByRole('button', { name: /2020/ }).waitFor();
  await page.getByRole('button', { name: 'אלופות' }).click();
  await years.getByRole('button', { name: '25/26 גבי', pressed: true }).waitFor();
  // The years are also turned one at a time, by the arrows under the podium and the keys.
  const year = page.getByRole('list', { name: 'עונות' }).locator('[aria-pressed="true"]');
  await page.getByRole('button', { name: 'עונה קודמת: 24/25' }).click();
  assert.match(await year.innerText(), /24\/25/);
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'עונה קודמת: 24/25' }).waitFor();
  assert.match(await year.innerText(), /25\/26/);
  assert.ok(await page.getByRole('button', { name: 'עונה הבאה', exact: true }).isDisabled());
  // The whole season is under its podium, with no other press.
  await page.getByRole('table').getByText('שקשוקה FC').waitFor();
  await page.getByRole('heading', { level: 2, name: /ליגת האלופות\s*25\/26/ }).waitFor();
  assert.match(page.url(), /#\/seasons\/ucl\/22$/);
  await page.keyboard.press('ArrowLeft'); // the way the arrow beside the earlier season points
  await page.getByRole('heading', { level: 2, name: /24\/25/ }).waitFor();
  await page.getByRole('button', { name: 'עונה קודמת: 23/24' }).click();
  await page.getByRole('heading', { level: 2, name: /23\/24/ }).waitFor();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('heading', { level: 2, name: /24\/25/ }).waitFor();
  const wayBack = page.getByRole('navigation', { name: 'הדרך חזרה' }).getByRole('link');
  assert.equal(
    await wayBack.count(),
    0,
    'in the room of the seasons there is nowhere to go back to',
  );
  step(
    'desktop: the years beside their podium, the whole season, and the ones on either side of its year',
  );

  // Old seasons with only a champion, or only the first two, on record.
  for (const [id, people] of [
    [22, 3],
    [13, 2],
    [17, 1],
  ]) {
    await page.goto(`${url}#/season/${id}`);
    const podium = page.getByRole('group', { name: 'פודיום' });
    await podium.waitFor();
    await page.waitForFunction(
      (n) =>
        document.querySelectorAll('[role="group"][aria-label="פודיום"] a:not([aria-hidden])')
          .length === n,
      people,
    );
    assert.equal(await podium.locator('span[data-place]').count(), 3 - people, 'cups covered');
    await noBrokenPictures(page, `season ${id}`);
  }
  await page.goto(`${url}#/season/22`);
  await page.locator('a.shine[data-place="1"]').click();
  const peek = page.getByRole('dialog', { name: 'גבי' });
  await peek.getByText('מקום 1 · 876 נקודות').waitFor();
  assert.match(page.url(), /#\/season\/22$/, 'a card opens over the page, which stays');
  await page.goBack();
  await peek.waitFor({ state: 'hidden' });
  assert.match(page.url(), /#\/season\/22$/, 'back closes the card and no more');
  await page.locator('a.shine[data-place="1"]').click();
  await page.keyboard.press('Escape');
  await peek.waitFor({ state: 'hidden' });
  step('desktop: the podium shows a trophy only for a place on record, and it opens the champion');

  await page.getByRole('button', { name: 'הוכחה' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await dialog.getByRole('img').waitFor();
  await dialog.getByRole('status').waitFor({ state: 'detached' });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  step('desktop: the proof opens in a dialog, loads past its spinner, Esc closes it');

  // The share menu by the keyboard: the arrows walk in it, and Esc leads back to its button.
  const share = page.getByRole('button', { name: 'שיתוף' });
  const onItem = (n) =>
    page.waitForFunction(
      (i) => document.querySelectorAll('[role="menuitem"]')[i] === document.activeElement,
      n,
    );
  await share.press('Enter');
  await onItem(0);
  await page.keyboard.press('ArrowDown');
  await onItem(1);
  await page.keyboard.press('Home');
  await onItem(0);
  await page.keyboard.press('ArrowUp');
  await onItem((await page.getByRole('menuitem').count()) - 1);
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  assert.ok(await share.evaluate((el) => el === document.activeElement), 'the focus is back');
  await share.press('Enter');
  await onItem(0);
  await page.keyboard.press('Tab');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  step('desktop: the share menu works with the keyboard alone');

  const sheet = (await download(page, /טבלה לאקסל/)).toString('utf8');
  assert.ok(sheet.startsWith('PK') && sheet.includes('Shark Tank'), 'a spreadsheet file');
  assert.equal(sheet.split('<row ').length - 1, 7);
  const png = await download(page, /תמונה לשיתוף/);
  assert.deepEqual([...png.subarray(1, 4)], [0x50, 0x4e, 0x47], 'a PNG file');
  step('desktop: downloads: a season as a spreadsheet and as a picture');

  // Pressed with Ctrl, a name in the table opens a tab of its own, and nothing over this page.
  const name = page.locator('tbody tr').nth(1).getByRole('link');
  const [tab] = await Promise.all([
    context.waitForEvent('page'),
    name.click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await tab.waitForURL(/#\/player\/4$/);
  await tab.close();
  assert.equal(await page.getByRole('dialog').count(), 0, 'the page itself stays as it was');
  step('desktop: a name in a table opens in another tab like any link');

  // From the card to the player's page, and back past the card to the same place.
  const row = page.locator('tbody tr').nth(1);
  await row.scrollIntoViewIfNeeded();
  const place = await page.evaluate(() => window.scrollY);
  const toMatan = page.getByRole('dialog').getByRole('link', { name: 'לעמוד של מתן' });
  await row.click();
  await toMatan.click();
  await page.getByRole('heading', { level: 1, name: 'מתן' }).waitFor();
  assert.match(page.url(), /#\/player\/4$/);
  assert.equal(await wayBack.innerText(), 'חזרה לליגת האלופות 25/26');
  await wayBack.click();
  await page.getByRole('heading', { level: 2, name: /25\/26/ }).waitFor();
  await page.waitForFunction((y) => Math.abs(window.scrollY - y) < 3, place);
  assert.equal(await page.getByRole('dialog').count(), 0, 'the card is not open again');
  await row.click();
  await toMatan.click();
  await page.getByRole('heading', { level: 1, name: 'מתן' }).waitFor();
  step("desktop: a player's card, their page, and the way back to the very place");
  await context.close();
}
