// The rank lines: picking players, another competition, and the zoom, with a mouse and with fingers.

import assert from 'node:assert/strict';
import { DESKTOP, noBrokenPictures, PHONE } from '../lib.mjs';

export const run = (site) => Promise.all([desktop(site), fingers(site)]);

async function desktop({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'lines');
  await page.goto(url);
  await page.getByRole('navigation').getByRole('link', { name: 'שחקנים' }).click();
  await page.getByRole('heading', { level: 1, name: 'שחקנים' }).waitFor();
  const everyone = page.locator('main a[href^="#/player/"]');
  assert.equal(await everyone.count(), 9);
  assert.match(await everyone.first().innerText(), /מתן\s*11 אליפויות/, 'most titles first');
  await noBrokenPictures(page, 'players');
  await page.getByRole('link', { name: /קווי הדירוג/ }).click();
  await page.waitForURL(/#\/lines$/);
  step('desktop: every player by their medal, and the way to the rank lines');

  const chart = page.getByRole('img', { name: /ליגת האלופות/ });
  await chart.waitFor();
  assert.ok((await chart.locator('path[pathLength]').count()) > 5, 'the chart draws the lines');
  const matanChip = page.getByRole('button', { name: /^מתן/ }).first();
  await matanChip.click();
  assert.equal(await matanChip.getAttribute('aria-pressed'), 'true');
  const gabiChip = page.getByRole('button', { name: /^גבי/ }).first();
  await gabiChip.click();
  await page.mouse.move(0, 0);
  assert.equal(await matanChip.getAttribute('aria-pressed'), 'true', 'picks add up');
  assert.equal(await chart.locator('[data-active]').count(), 2, 'two lines stand out');
  await gabiChip.click();
  await page.getByRole('group', { name: 'תחרות' }).getByRole('button', { name: 'מונדיאל' }).click();
  await page.getByRole('img', { name: /מונדיאל/ }).waitFor();
  step('desktop: rank lines chart draws, picks several players and switches competition');

  // time runs left to right in Hebrew too, and the axis zooms and resets
  await page.getByRole('group', { name: 'תחרות' }).getByRole('button', { name: 'אלופות' }).click();
  const ucl = page.getByRole('img', { name: /ליגת האלופות/ });
  await ucl.waitFor();
  const labelX = (text) =>
    ucl
      .locator('text', { hasText: text })
      .first()
      .evaluate((el) => el.getBoundingClientRect().x);
  assert.ok((await labelX('15/16')) < (await labelX('25/26')), 'oldest season on the left');
  const reset = page.getByRole('button', { name: 'כל העונות' });
  assert.equal(await reset.isDisabled(), true);
  await page.getByRole('button', { name: 'הגדלה' }).click();
  await page.getByRole('button', { name: 'הגדלה' }).click();
  assert.equal(await reset.isDisabled(), false);
  assert.equal(
    await ucl.locator('text', { hasText: '15/16' }).count(),
    0,
    'zoomed in on the middle',
  );
  await reset.click();
  await ucl.locator('text', { hasText: '15/16' }).waitFor();
  assert.match(page.url(), /#\/lines\/ucl$/, 'the competition is in the address');
  step('desktop: the chart runs left to right and zooms in and back out');

  // Whoever is picked and never played a competition dims nobody in it.
  await page.getByRole('button', { name: 'כולם' }).click();
  await page.getByRole('button', { name: /^נעה/ }).click();
  assert.equal(await page.locator('[data-active]').count(), 1);
  await page.getByRole('button', { name: 'יורו' }).click();
  await page.getByRole('img', { name: /יורו/ }).waitFor();
  assert.equal(await page.locator('[data-dim]').count(), 0, 'every line is as bright as another');
  await page.getByRole('button', { name: 'כולם', pressed: true }).waitFor();
  step('desktop: a player who was not in a competition leaves its lines alone');
  await context.close();
}

async function fingers({ url, open, step }) {
  const { context, page } = await open(PHONE, 'lines, fingers');
  await page.goto(`${url}#/lines/ucl`);
  const chart = page.getByRole('img', { name: /ליגת האלופות/ });
  await chart.scrollIntoViewIfNeeded();
  const area = await chart.boundingBox();
  assert.ok(area);
  const touch = await context.newCDPSession(page);
  /** Where the fingers are now, by their number, as parts of the chart's width. */
  const fingersAt = (type, places) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: Object.entries(places).map(([id, part]) => ({
        id: Number(id),
        x: area.x + area.width * part,
        y: area.y + 90,
      })),
    });
  const zoomedOut = page.getByRole('button', { name: 'כל העונות', disabled: true });
  await zoomedOut.waitFor();
  await fingersAt('touchStart', { 1: 0.4 });
  await fingersAt('touchStart', { 1: 0.4, 2: 0.6 });
  await fingersAt('touchMove', { 1: 0.2, 2: 0.8 });
  await zoomedOut.waitFor({ state: 'detached' });
  // One finger is lifted a moment before the other, which still moves a little.
  await fingersAt('touchEnd', { 1: 0.2 });
  await fingersAt('touchMove', { 1: 0.22 });
  await fingersAt('touchMove', { 1: 0.23 });
  await fingersAt('touchEnd', {});
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.equal(await zoomedOut.count(), 0, 'the zoom stays as the fingers left it');
  await page.getByRole('button', { name: 'כל העונות' }).click();
  await zoomedOut.waitFor();
  await context.close();
  step('phone: two fingers zoom the chart, and it stays so when they are lifted');
}
