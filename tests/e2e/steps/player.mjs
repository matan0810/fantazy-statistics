// A player's page on a desktop: a tab for each of its parts.

import assert from 'node:assert/strict';
import { DESKTOP, noBrokenPictures } from '../lib.mjs';

export async function run({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'player');
  await page.goto(`${url}#/player/4`);
  await page.getByRole('heading', { level: 1, name: 'מתן' }).waitFor();
  const cabinet = page.getByRole('region', { name: 'ארון הגביעים' });
  const trophies = cabinet.getByRole('listitem').filter({ has: page.locator('.metal') });
  assert.equal(await trophies.count(), 21, 'a trophy or a medal for every podium');
  const medalsOf = (place) => trophies.getByRole('img', { name: place }).count();
  assert.deepEqual([await medalsOf('מקום שני'), await medalsOf('מקום שלישי')], [8, 2]);
  await noBrokenPictures(page, 'player');
  await page.getByRole('button', { name: 'העונות', exact: true }).click();
  assert.match(page.url(), /#\/player\/4\/seasons$/);
  assert.equal(await page.locator('main li a.lit').count(), 8);
  await page.getByRole('button', { name: 'כל 23 העונות' }).click();
  assert.equal(await page.locator('main li a.lit').count(), 23);
  const teams = page.getByRole('region', { name: 'כל השמות' }).getByRole('link');
  assert.equal(await teams.count(), 23, 'every team name once');
  await teams.filter({ hasText: 'FC Omelette' }).click();
  await page.getByRole('link', { name: 'לעונה המלאה' }).click();
  await page.getByRole('heading', { level: 1, name: /25\/26/ }).waitFor();
  // A walk along the seasons does not lose where it began.
  await page.keyboard.press('ArrowLeft');
  await page.getByRole('heading', { level: 1, name: /24\/25/ }).waitFor();
  const wayBack = page.getByRole('navigation', { name: 'הדרך חזרה' }).getByRole('link');
  assert.equal(await wayBack.innerText(), 'חזרה למתן');
  await wayBack.click();
  await page.getByRole('region', { name: 'כל השמות' }).waitFor();
  await page.getByRole('button', { name: /^תחרות/ }).click();
  const competitions = page.getByRole('group', { name: 'תחרות' });
  await competitions.getByRole('button', { name: 'ליגת העל' }).click();
  await page.getByRole('img', { name: /ליגת העל/ }).waitFor();
  assert.match(page.url(), /#\/player\/4\/ligat-haal$/);
  await page.getByRole('button', { name: 'היריבים' }).click();
  const rivals = page.getByRole('region', { name: 'היריבים' });
  assert.equal(await rivals.getByRole('link').count(), 8);
  // The gold figure (seasons above) sits on the side the gold rule starts from.
  const [above, below] = await rivals
    .getByRole('link')
    .first()
    .locator('.num > span:not(:nth-child(2))')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().x));
  assert.ok(above > below, 'head to head reads from the right in Hebrew');
  await page.goto(`${url}#/player/9`);
  await page.getByRole('region', { name: 'העונות' }).waitFor(); // no trophies to open on
  await page.getByRole('button', { name: 'ארון הגביעים' }).click();
  await page.getByText('הגביע הראשון עוד מחכה.').waitFor();
  assert.match(page.url(), /#\/player\/9\/trophies$/);
  await page.goto(`${url}#/player/3`);
  await page.getByRole('button', { name: 'ארון הגביעים' }).click();
  await page.getByRole('link', { name: /חזרה אחרי 8 שנים/ }).waitFor(); // a cabinet with no trophy
  await page.goto(`${url}#/season/21`);
  const jumped = page.getByRole('row').filter({ hasText: 'קפיצת העונה · שיא אישי' });
  assert.match(await jumped.innerText(), /גיא/);
  step('desktop: milestones in the cabinet and in the final table');
  step('desktop: the player page: trophies, seasons, one competition and rivals, a tab each');
  await context.close();
}
