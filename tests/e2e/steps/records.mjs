// The records on a desktop: the chapters, what counts, and the way back from a record.

import assert from 'node:assert/strict';
import { DESKTOP, settled } from '../lib.mjs';

export async function run({ url, open, step }) {
  const { context, page } = await open(DESKTOP, 'records');
  await page.goto(`${url}#/stats`);
  await page.getByRole('heading', { level: 1, name: 'שיאים' }).waitFor();
  assert.match(page.url(), /#\/records$/);
  assert.match(
    await page.locator('main li').first().innerText(),
    /קפיצת העונה/,
    'opens with progress, not with whoever wins most',
  );
  await page.getByRole('button', { name: 'הפודיום', exact: true }).click();
  const figure = () =>
    page
      .getByRole('link', { name: /הכי הרבה אליפויות/ })
      .locator('.num')
      .innerText();
  assert.equal(await figure(), '9');
  const counts = (name) =>
    page.getByRole('group', { name: 'תחרויות בחישוב' }).getByRole('switch', { name });
  const chosen = () => page.getByRole('switch', { checked: true }).count();
  // Chosen at the head of the site, over the page that follows it at once.
  const openCounted = async () => {
    await page.getByRole('button', { name: /^\d תחרויות/ }).click();
    await counts('ליגת העל').waitFor();
  };
  await openCounted();
  assert.equal(await chosen(), 3);
  assert.ok(!(await counts('ליגת העל').isChecked()), 'the Israeli league is not counted at first');
  await counts('ליגת העל').check();
  await page.getByRole('button', { name: 'חזרה לברירת המחדל' }).click();
  assert.ok(!(await counts('ליגת העל').isChecked()), 'and back to the default');
  await counts('ליגת העל').check();
  // A press that began inside the window and ended outside it is not a wish to close it.
  const inside = await counts('ליגת העל').boundingBox();
  assert.ok(inside);
  await page.mouse.move(inside.x, inside.y);
  await page.mouse.down();
  await page.mouse.move(5, 5, { steps: 3 });
  await page.mouse.up();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.ok(await counts('ליגת העל').isVisible(), 'the window stays');
  await page.mouse.click(5, 5);
  await counts('ליגת העל').waitFor({ state: 'hidden' });
  await openCounted();
  await page.getByRole('button', { name: 'סיום' }).click();
  await page.getByRole('button', { name: '4 תחרויות מתוך 4 בחישוב' }).waitFor();
  assert.equal(await figure(), '11');
  await page.reload();
  assert.equal(await figure(), '11', 'the choice is kept');
  step('desktop: the old #/stats address opens records, which count what was chosen');

  // A move made the moment the first screen is drawn, before the site listens for one.
  const hasty = await page.context().newPage();
  await hasty.addInitScript(() => {
    new MutationObserver((_, drawing) => {
      if (!document.querySelector('h1')) return;
      drawing.disconnect();
      window.location.hash = '#/records';
    }).observe(document, { childList: true, subtree: true });
  });
  await hasty.goto(`${url}#/about`);
  await hasty.getByRole('heading', { level: 1, name: 'שיאים' }).waitFor();
  await hasty.close();
  step('desktop: a move made while the site is still opening is not lost');

  await page.getByRole('button', { name: 'על קוצו של יוד' }).click();
  assert.match(page.url(), /#\/records\/margins$/);
  // back from a record returns to the same place on the page, not only the same page
  const battle = page.getByRole('link', { name: /קרב על כל נקודה/ });
  assert.match(await battle.innerText(), /המקום ה-4, לפני נתי/);
  await page.evaluate(() => window.scrollTo({ top: 300 }));
  const before = await settled(page);
  await battle.click();
  await page.getByRole('link', { name: 'לעונה המלאה' }).click();
  await page.waitForURL(/#\/season\/\d+$/);
  await page.getByRole('heading', { level: 1, name: /יורו/ }).waitFor();
  assert.ok((await page.evaluate(() => window.scrollY)) < 5, 'a new page starts at the top');
  await page.goBack();
  await page.getByRole('heading', { level: 1, name: 'שיאים' }).waitFor();
  await page.waitForFunction((y) => Math.abs(window.scrollY - y) < 3, before);
  await battle.waitFor(); // on the same chapter
  for (const [tab, labels] of [
    ['סיפורי הליגה', ['מעל האלוף', 'היציב', 'הכושר הנוכחי', 'נאמן לשם']],
    ['הפודיום', ['הכי הרבה אליפויות', 'הסגן הנצחי', 'הברונזה הנצחית', 'ההמתנה הארוכה']],
    ['התקדמות', ['הקפיצה הגדולה', 'הכי הרבה שיאים אישיים', 'הקאמבק']],
    ['על קוצו של יוד', ['קרב על כל נקודה', 'היריבות הגדולה', 'הלב השבור', 'העונה הגדולה בלי תואר']],
  ]) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    for (const label of labels) await page.getByRole('link', { name: new RegExp(label) }).waitFor();
  }
  step('desktop: a chapter at a time, and back from a record returns to the same place');

  const closest = page.getByRole('link', { name: /הלב השבור/ });
  assert.match(await closest.innerText(), /עם מתן/);
  await closest.click();
  await page.getByRole('link', { name: 'לעונה המלאה' }).click();
  await page.waitForURL(/#\/season\/4$/);
  await page.goBack();
  await openCounted();
  for (const name of ['ליגת האלופות', 'מונדיאל', 'יורו', 'ליגת העל']) await counts(name).uncheck();
  await page.keyboard.press('Escape');
  for (const hash of ['#/records', '#/']) {
    await page.goto(url + hash);
    await page.getByText('לא נבחרו תחרויות.').waitFor();
  }
  await page.getByRole('button', { name: 'בחירת תחרויות' }).click();
  await counts('ליגת האלופות').check();
  await page.keyboard.press('Escape');
  await page.goto(`${url}#/records`);
  await page.locator('main li').first().waitFor();
  step('desktop: a record leads to its season and names the runner-up; no competition, no figures');

  await page.goto(`${url}#/player/2/ligat-haal`);
  await page.getByRole('img', { name: /ליגת העל/ }).waitFor();
  step('desktop: a player address can open the career on a competition');
  await context.close();
}
