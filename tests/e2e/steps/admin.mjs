// The owner's area, on a phone: signing in, a new season with a screenshot, a correction, undo,
// and another device that sees each change. A server of its own, since it changes the league.

import assert from 'node:assert/strict';
import { startApi } from '../api.mjs';
import { noOverflow, PHONE, saved, shot } from '../lib.mjs';
import { headerFits } from './screens.mjs';

const SCREENSHOT = new URL('../../../public/proofs/champions/', import.meta.url);

export async function run({ url, open, step }) {
  const api = await startApi(url);
  const { context, page } = await open(
    PHONE,
    'admin',
    api,
    // Deleting the account fails once, on purpose; the real server never answers 503.
    /status of 503/,
  );
  const fits = async (where) => {
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await headerFits(page, `admin ${width}: ${where}`);
      await noOverflow(page, `admin ${width}: ${where}`);
    }
  };
  const button = (name) => page.getByRole('button', { name, exact: true });
  const title = (name) => page.getByRole('heading', { level: 1, name }).waitFor();

  // ---- a visitor: another device, looking at the site
  const { context: other, page: visitor } = await open(
    { viewport: { width: 1280, height: 800 }, locale: 'en-US' },
    'admin, visitor',
    api,
  );
  const loaded = [];
  visitor.on('request', (request) => loaded.push(request.url()));
  await visitor.goto(url);
  await visitor.getByRole('button', { name: 'Menu' }).click();
  const theirs = visitor.getByRole('dialog').getByRole('link');
  assert.deepEqual(await theirs.allInnerTexts(), ['Sign in', 'Settings'], 'no admin for a visitor');
  await theirs.last().click();
  await visitor.goto(`${url}#/players`);
  assert.equal(
    await visitor
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Privacy' })
      .getAttribute('href'),
    'https://matan0810.github.io/privacy.html#en',
    'the foot of the page leads to the shared privacy page, in the language of the site',
  );
  assert.ok(!loaded.some((file) => /AdminScreen/.test(file)), 'visitors load nothing of the admin');

  // ---- signing in
  // The address the site's own privacy page had leads to About; the shared one is linked at the foot.
  await page.goto(`${url}#/privacy`);
  await page.waitForURL(/#\/about$/);
  await page.goto(`${url}#/admin`);
  await title('מסך אדמין');
  assert.equal(
    await page.locator('main').getByRole('link', { name: 'פרטיות' }).getAttribute('href'),
    'https://matan0810.github.io/privacy.html',
    'the shared privacy page is beside the sign-in',
  );
  await shot(page, 'sign in');
  await fits('sign in');
  await button('כניסה עם Google').click();
  await title('המסך הזה פתוח רק לאדמין');
  assert.match(page.url(), /#\/admin$/, 'the code left the address');
  await fits('not an admin');
  const code = await page.locator('main p[dir="ltr"]').innerText();
  assert.match(code, /^[0-9a-f]{4}(-[0-9a-f]{4}){2}$/);
  api.admit(code);
  await page.reload();
  await button('הצגת היומן').click();
  await page.getByText('עוד לא היו שינויים.').waitFor();
  await page.getByRole('button', { name: 'תפריט' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'מסך אדמין' }).click();
  await fits('home');
  step('admin: signing in shows the account its code, and the owner is let in by it');

  // ---- a new season, typed on a phone that closes the page in the middle
  await page.getByRole('link', { name: 'עונה חדשה' }).click();
  await title('עונה חדשה');
  assert.equal(await page.getByLabel('שנת הסיום').inputValue(), '2027', 'the next year is ready');
  await button('תצוגה מקדימה').click();
  await page.getByText('עוד לא נכתבה אף תוצאה.').waitFor();
  // The way on sticks to the bottom, above the bar of rooms and not under it.
  const way = await button('תצוגה מקדימה').boundingBox();
  const rooms = await page.locator('header nav').boundingBox();
  assert.ok(way && rooms && way.y + way.height <= rooms.y, 'the bar of rooms hides no button');
  const type = (field, player, value) => page.getByLabel(`${field}, ${player}`).fill(value);
  // Starting over deletes what was typed, so it asks first, with the focus on Cancel.
  const points = page.getByLabel('נקודות, מתן');
  await points.fill('800');
  await button('תצוגה מקדימה').click();
  await button('חזרה לעריכה').click();
  await page.getByLabel('נקודות, נתי').fill('abc');
  await button('תצוגה מקדימה').click();
  const missing = page.getByText(/^נתי: /);
  await missing.waitFor();
  await button('להתחיל מחדש').click();
  const question = page.getByRole('dialog', { name: 'להתחיל מחדש' });
  await question.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'ביטול');
  await fits('starting over, asked');
  await page.keyboard.press('Enter');
  await question.waitFor({ state: 'detached' });
  assert.equal(await points.inputValue(), '800', 'Cancel deletes nothing');
  await button('להתחיל מחדש').click();
  await question.getByRole('button', { name: 'להתחיל מחדש' }).click();
  await question.waitFor({ state: 'detached' });
  assert.equal(await points.inputValue(), '');
  assert.equal(await missing.count(), 0, 'nor is there anything wrong with it any more');
  assert.equal(await button('להתחיל מחדש').count(), 0, 'nothing is left to delete');
  await type('נקודות', 'מתן', '900');
  await type('נקודות', 'נתי', '950');
  await type('נקודות', 'גבי', '900');
  assert.equal(await page.getByLabel('מקום, נתי').inputValue(), '1', 'places follow the points');
  await page.reload();
  await title('עונה חדשה');
  assert.equal(await page.getByLabel('נקודות, נתי').inputValue(), '950', 'kept on the device');
  await type('קבוצה', 'נתי', 'E2E United');
  await type('מקום', 'מתן', '1');
  await button('תצוגה מקדימה').click();
  await page.getByText('המקום הזה כבר תפוס.').waitFor();
  await type('מקום', 'מתן', '2');
  await type('מקום', 'גבי', '3');
  await page
    .locator('input[type="file"]')
    .setInputFiles(new URL('Screenshot_20180529-192920.png', SCREENSHOT).pathname);
  const picture = page.locator('main figure img');
  await picture.waitFor();
  await page.waitForFunction((img) => img.naturalWidth > 0, await picture.elementHandle());
  await fits('the form');
  await button('תצוגה מקדימה').click();
  await title('כך זה ייראה');
  await page.getByRole('table').getByText('E2E United').waitFor();
  await fits('the preview');
  await button('פרסום').click();
  await page.waitForURL(/#\/season\/24$/);
  await page.getByRole('heading', { level: 2, name: /26\/27/ }).waitFor();
  step('admin: a new season is typed, kept through a reload, previewed and published');

  // ---- everyone sees it, screenshot and all
  await visitor.goto(`${url}#/season/24`);
  await visitor.reload();
  await visitor.getByRole('table').getByText('E2E United').waitFor();
  await visitor.keyboard.press('Shift');
  await visitor.getByRole('button', { name: 'Proof' }).click();
  await visitor.locator('dialog img:not([data-loading])').waitFor();
  assert.ok(await visitor.locator('dialog img').evaluate((img) => img.naturalWidth > 100));
  step('admin: another device has the season and its screenshot at once');

  // ---- a correction, then undo
  const correct = page.getByLabel('תיקון עונה קיימת');
  await page.goto(`${url}#/admin`);
  await correct.selectOption({ label: 'ליגת האלופות 26/27 · פתוחה' });
  await title('תיקון עונה');
  await type('קבוצה', 'נתי', 'E2E City');
  await button('תצוגה מקדימה').click();
  await button('פרסום').click();
  await page.waitForURL(/#\/season\/24$/);
  await page.getByRole('table').getByText('E2E City').waitFor();
  await page.goto(`${url}#/admin`);
  const showLog = () => button('הצגת היומן').click();
  const log = page.getByRole('region', { name: 'יומן השינויים' }).getByRole('listitem');
  await showLog();
  await log.nth(1).waitFor();
  assert.equal(await button('ביטול השינוי').count(), 1, 'only the last change can be undone');
  await log
    .first()
    .getByText(/^קוד חשבון: /)
    .waitFor();
  await fits('the log');
  await button('ביטול השינוי').click();
  await log.nth(2).waitFor();
  await page.goto(`${url}#/season/24`);
  await page.getByRole('table').getByText('E2E United').waitFor();
  step('admin: a season is corrected, and the change undone from the log');

  // ---- a season of the past: never opened, one value at a time after confirming with Google
  const fixPoints = async (to) => {
    await page.getByLabel('של מי הטעות?').selectOption({ label: 'נתי' });
    await page.getByLabel('מה רשום לא נכון?').selectOption({ label: 'נקודות' });
    await page.getByLabel('הערך הנכון').fill(to);
  };
  await page.goto(`${url}#/admin`);
  await correct.selectOption({ label: 'ליגת האלופות 25/26 · נעולה' });
  await title('העונה נעולה');
  assert.equal(await page.getByLabel('שנת הסיום').count(), 0, 'the season is not editable');
  await fixPoints('799');
  await page.getByText('הערך לא תקין, או זהה למה שכבר רשום.').waitFor();
  assert.equal(await button('תצוגה מקדימה').isDisabled(), true, 'nothing to correct yet');
  await fixPoints('860');
  await fits('locked');
  await button('תצוגה מקדימה').click();
  await page.getByRole('heading', { name: 'זה מה שישתנה' }).waitFor();
  await page.getByText(/^נתי, נקודות: /).waitFor();
  await fits('the correction');
  await button('תיקון הערך הזה').click();
  await page.getByRole('heading', { level: 2, name: 'ליגת האלופות 25/26' }).waitFor();
  await page.goto(`${url}#/admin/22`);
  await title('העונה נעולה');
  assert.equal(await page.getByLabel('של מי הטעות?').count(), 0, 'one confirmation, one value');
  await fits('confirm again');
  await button('אישור עם Google').click();
  await page.getByLabel('של מי הטעות?').waitFor();
  assert.match(page.url(), /#\/admin\/22$/, 'back to the season, not to the start');
  await page.goto(`${url}#/admin`);
  await showLog();
  await log.getByText(/^נתי, נקודות: /).waitFor();
  await fits('the log with a correction');
  await log.getByRole('button', { name: 'ביטול השינוי' }).first().click();
  await log.getByText('ביטול שינוי: ליגת האלופות 25/26').waitFor();
  step('admin: a past season never opens; one value is corrected after confirming with Google');

  // ---- the site as a whole: numbers, a message to everyone, health, stopping sign-in
  const region = (name) => page.getByRole('region', { name });
  await region('האתר במספרים').getByText('0 מתוך 9').waitFor();
  await region('תקינות').getByText('לא היו ב-90 הימים האחרונים').nth(1).waitFor();
  await region('האתר במספרים')
    .getByText(/^\d+ בשבוע, \d+ בחודש$/)
    .first()
    .waitFor();
  const now = Date.now();
  api.sql(
    `INSERT INTO device_errors (version, message, file, at, screen, browsers, crash, devices, first_at, last_at)
     VALUES ('3.15.0', 'TypeError: Cannot read properties of undefined (reading ''season'')',
       'index-A1b2C3.js', '1:20345', 'season', 'Chrome 140 · Android, Safari 18 · iOS', 1, 2, ${now}, ${now})`,
  );
  await page.reload();
  await button('הצגת התקלות במכשירים').click();
  await region('תקינות').getByText('2 מכשירים · המסך קרס').waitFor();
  await fits('an error on devices');
  await button('טופל').click();
  await button('טופל').waitFor({ state: 'detached' });
  await showLog();
  await log.getByText('תקלה במכשיר סומנה כטופלה').waitFor();
  step('admin: visits are counted, and an error on devices is read and dealt with');
  const banner = visitor.getByRole('complementary', { name: 'A message to everyone' });
  assert.equal(await banner.count(), 0);
  assert.ok(await button('פרסום ההודעה').isDisabled(), 'an empty message is not published');
  await page
    .getByLabel('בעברית', { exact: true })
    .fill('העונה החדשה מתחילה ביום שלישי בשעה שמונה בערב');
  await page.getByLabel('באנגלית (לא חובה)').fill('The new season starts on Tuesday at eight');
  await button('3 ימים').click();
  await fits('a message being written');
  await button('פרסום ההודעה').click();
  await page.getByRole('complementary', { name: 'הודעה לכולם' }).waitFor();
  await log.getByText('פורסמה הודעה לכולם').waitFor();
  assert.equal(
    await log.first().getByRole('button').count(),
    0,
    'a message is taken down in its place, not undone from the log',
  );
  await fits('a message to everyone');
  await visitor.reload();
  await banner.getByText('The new season starts on Tuesday at eight').waitFor();
  await noOverflow(visitor, 'a visitor with a message');
  await button('הורדת ההודעה').click();
  await button('פרסום ההודעה').waitFor();
  await visitor.reload();
  await visitor.getByRole('heading', { level: 1 }).waitFor();
  await banner.waitFor({ state: 'detached' });
  step('admin: a message to everyone, in each language, until it is taken down');

  await page.getByText('פעולות מסוכנות').click();
  await button('עצירת הכניסה לאתר').click();
  assert.equal(
    await page.evaluate(() => document.activeElement?.textContent),
    'ביטול',
    'the safe button has the focus',
  );
  await fits('stopping sign-in');
  await page.getByRole('dialog').getByRole('button', { name: 'עצירת הכניסה לאתר' }).click();
  await page.getByText('הכניסה לאתר עצורה. רק האדמין יכול להיכנס.').waitFor();
  api.signsIn('a cousin');
  await visitor.goto(`${url}#/my-medal`);
  await visitor.getByRole('button', { name: 'Sign in with Google' }).click();
  await visitor.getByText('Signing in is stopped for now. Try again later.').waitFor();
  api.signsIn('the owner');
  await button('להחזיר את הכניסה').click();
  await log.getByText('הכניסה לאתר חזרה לפעול').waitFor();
  step('admin: signing in is stopped and allowed again, and who tries meanwhile is told');

  // ---- a copy, and leaving
  await page.goto(`${url}#/admin`);
  const copy = JSON.parse(await saved(page, () => button('הורדת הקובץ').click()));
  assert.equal(copy.seasons.length, 24);
  assert.equal(await button('מחיקת החשבון').count(), 0, 'deleting is not among the daily buttons');
  await page.getByRole('button', { name: 'תפריט' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'הגדרות', exact: true }).click();
  await fits('the settings, signed in');
  await page.getByText('חשבון שלא היה בשימוש 8 שנים נמחק אוטומטית.').waitFor();
  await page.getByRole('button', { name: 'תפריט' }).click();
  // Who it is first, and signing out last.
  const lines = await page.getByRole('dialog').locator('a, button').allInnerTexts();
  assert.match(lines[0], /המדליה שלי$/);
  assert.deepEqual(lines.slice(1), ['הגדרות', 'מסך אדמין', 'יציאה מהחשבון']);
  await shot(page, 'the menu');
  await fits('the menu, signed in');
  const [ended] = await Promise.all([
    page.waitForRequest((r) => r.method() === 'DELETE' && r.url().endsWith('/auth/session')),
    button('יציאה מהחשבון').click(),
  ]);
  assert.match(ended.headers().authorization ?? '', /^Bearer /, 'the server is told too');
  assert.equal(await button('מחיקת החשבון').count(), 0, 'the settings follow at once');
  const wayIn = page.getByRole('dialog').getByRole('link', { name: 'התחברות' });
  await page.getByRole('button', { name: 'תפריט' }).click();
  await wayIn.click();
  await button('כניסה עם Google').click();
  // The address is the same before leaving for Google and after, so the session is what tells.
  await page.waitForFunction(() => localStorage.getItem('fantazy-statistics:account'));
  await page.waitForURL(/#\/my-medal$/);
  await page.goto(`${url}#/settings`);
  await button('מחיקת החשבון').click();
  const focused = () => page.evaluate(() => document.activeElement?.textContent);
  assert.equal(await focused(), 'ביטול', 'the safe button has the focus');
  assert.ok(await button('מחיקה לתמיד').isDisabled(), 'one press too many deletes nothing');
  await page.getByLabel(/^להמשך/).fill('מחיקה');
  await fits('deleting the account');
  const refuse = (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' })
      : route.fallback();
  await page.route('**/me', refuse);
  await button('מחיקה לתמיד').click();
  await page.getByText('זה לא הצליח, ושום דבר לא נמחק. נסו שוב.').waitFor();
  await page.unroute('**/me', refuse);
  await button('מחיקה לתמיד').click();
  await page.getByText('החשבון נמחק.').waitFor();
  await page.getByRole('button', { name: 'תפריט' }).click();
  await wayIn.waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => localStorage.getItem('fantazy-statistics:account')), null);
  await page.goto(`${url}#/signed-in/${'x'.repeat(43)}`);
  await page.getByText(/הכניסה לא הושלמה בזמן/).waitFor();
  step('admin: the league can be saved, and signing out or deleting the account ends the session');
  await Promise.all([context.close(), other.close()]);
}
