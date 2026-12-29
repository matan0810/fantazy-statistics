// Players and medals: the owner adds a player and sends personal links, and a player on a phone
// of their own signs in with one and changes their medal, which is all they can do.

import assert from 'node:assert/strict';
import { startApi } from '../api.mjs';
import { noBrokenPictures, noOverflow, PHONE, shot } from '../lib.mjs';

/** The glass of a medal in the colour called חלודה (src/ui/enamel.ts). */
const RUST = '#540200';

export async function run({ url, open, step }) {
  const api = await startApi(url);
  // Opening a link that was used is refused, and the browser says so in its console.
  const owner = await open(PHONE, 'players, owner', api, /status of 404/);
  const guest = await open(PHONE, 'players, player', api, /status of 404/);
  const look = async ({ page }, name) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await noOverflow(page, `players ${width}: ${name}`);
    }
    await noBrokenPictures(page, `players: ${name}`);
    await shot(page, name);
  };
  const button = ({ page }, name) => page.getByRole('button', { name, exact: true });
  const title = ({ page }, name) => page.getByRole('heading', { level: 1, name }).waitFor();
  const medal = ({ page }, name) => page.getByRole('button', { name, exact: true });

  // ---- the owner comes in
  await owner.page.goto(`${url}#/admin/players`);
  await button(owner, 'כניסה עם Google').click();
  await title(owner, 'המסך הזה פתוח רק לאדמין');
  api.admit(await owner.page.locator('main p[dir="ltr"]').innerText());
  await owner.page.reload();
  await title(owner, 'שחקנים ומדליות');
  assert.match(owner.page.url(), /#\/admin\/players$/, 'signing in comes back to the same page');
  const list = owner.page.getByRole('list', { name: 'שחקנים ומדליות' });
  await list.getByText('לא מחובר').nth(8).waitFor();
  await look(owner, 'the list');

  // ---- a new player
  await button(owner, 'שחקן חדש').click();
  const dialog = owner.page.getByRole('dialog');
  await dialog.getByLabel('כינוי בעברית').fill('תמר');
  assert.equal(await button(owner, 'הוספת השחקן').isDisabled(), true, 'a name and a medal first');
  await dialog.getByLabel('כינוי באנגלית').fill('Tamar');
  assert.equal(await medal(owner, 'שף').count(), 0, 'a medal someone wears is not offered');
  await medal(owner, 'אריה').click();
  await look(owner, 'a new player');
  await button(owner, 'הוספת השחקן').click();
  await list.getByText('תמר').waitFor();
  assert.equal(await list.getByRole('listitem').count(), 10);
  // With no season behind them, no page may break.
  for (const hash of ['#/player/10', '#/duel/10/4', '#/duel/4/10', '#/admin/new', '#/quiz', '#/']) {
    await owner.page.goto(url + hash);
    await owner.page.locator('h1').first().waitFor();
    await noOverflow(owner.page, `a new player: ${hash}`);
    await noBrokenPictures(owner.page, `a new player: ${hash}`);
    if (hash === '#/player/10') await shot(owner.page, 'their page');
    if (hash === '#/admin/new') await owner.page.getByLabel('נקודות, תמר').waitFor();
  }
  step('players: the owner adds a player, who is in every list and breaks no page');

  // ---- a personal link
  await owner.page.goto(`${url}#/admin/players`);
  const act = async (name, action) => {
    await owner.page.getByRole('button', { name: `פעולות: ${name}` }).click();
    await owner.page.getByRole('menuitem', { name: action }).click();
  };
  await act('נתי', 'קישור אישי');
  const link = await dialog.locator('p[dir="ltr"]').innerText();
  assert.ok(link.startsWith(`${url}#/join/2/`), link);
  await look(owner, 'the link');
  await owner.page.keyboard.press('Escape');
  await list.getByText('נשלח קישור, עוד לא נכנס').waitFor();
  // Whoever sends the link may open it first: that alone does not spend it.
  await owner.page.goto(link);
  await button(owner, 'כן, אני נתי').waitFor();

  // ---- the player, on their own phone
  api.signsIn('nati');
  await guest.page.goto(link);
  await title(guest, 'שלום נתי');
  await look(guest, 'the personal link');
  await button(guest, 'כניסה עם Google').click();
  await button(guest, 'כן, אני נתי').click();
  await title(guest, 'המדליה שלי');
  assert.match(guest.page.url(), /#\/my-medal$/);
  assert.equal(await medal(guest, 'קלשון').getAttribute('aria-pressed'), 'true');
  assert.equal(await medal(guest, 'אריה').count(), 0, 'taken by the new player');
  assert.equal(await button(guest, 'שמירה').count(), 0, 'nothing to save yet');
  await medal(guest, 'דרקון').click();
  await guest.page.getByRole('button', { name: 'צבע', exact: true }).click();
  assert.equal(
    await guest.page.getByRole('button', { name: 'כחול', exact: true }).count(),
    0,
    'a colour someone has is not offered',
  );
  await guest.page.getByRole('button', { name: 'חלודה', exact: true }).click();
  await look(guest, 'choosing');
  await button(guest, 'ביטול').click();
  await button(guest, 'שמירה').waitFor({ state: 'detached' });
  await guest.page.getByText(/ · קלשון$/).waitFor();
  await medal(guest, 'חלודה').click();
  await medal(guest, 'מדליה').click();
  await medal(guest, 'דרקון').click();
  await button(guest, 'שמירה').click();
  await guest.page.waitForURL(/#\/player\/2$/);
  await guest.page.locator('main header img[src$="medals/dragon-head.webp"]').waitFor();
  assert.equal(
    await guest.page
      .locator('main header img[src$="medals/dragon-head.webp"]')
      .evaluate((img) => img.style.getPropertyValue('--enamel')),
    RUST,
    'the medal is in the colour that was chosen',
  );
  await look(guest, 'worn');
  // Nothing of the owner's opens for them, and the way back to the medals is in the menu.
  await guest.page.goto(`${url}#/admin/players`);
  await title(guest, 'המסך הזה פתוח רק לאדמין');
  const corner = guest.page.getByRole('banner');
  await corner.getByRole('button', { name: 'תפריט' }).locator('img').waitFor();
  // The site's name and theirs, a long one too, stand side by side on every screen.
  const own = corner.getByRole('button', { name: 'תפריט' });
  await own.locator('span').evaluate((span) => (span.textContent = 'אלכסנדרה-מרים'));
  for (const width of [320, 360, 390, 768, 1024]) {
    await guest.page.setViewportSize({ width, height: 700 });
    const site = await corner.locator('a[href="#/"] > span').boundingBox();
    const me = await own.boundingBox();
    assert.ok(site && me && me.x >= 0 && me.x + me.width <= site.x, `${width}px: names meet`);
    if (width === 320) await shot(guest.page, 'long name');
  }
  await guest.page.getByRole('button', { name: 'תפריט' }).click();
  assert.equal(await guest.page.getByRole('link', { name: 'התחברות' }).count(), 0, 'already in');
  await shot(guest.page, 'menu');
  await guest.page.getByRole('dialog').getByRole('link', { name: 'המדליה שלי' }).click();
  await title(guest, 'המדליה שלי');
  await guest.page.getByRole('button', { name: 'תפריט' }).click();
  assert.equal(
    await guest.page.getByRole('dialog').getByRole('link', { name: 'מסך אדמין' }).count(),
    0,
  );
  await guest.page.keyboard.press('Escape');
  step('players: a personal link connects a player, who changes their own look and no more');

  // ---- everyone sees it, and the link is spent
  await owner.page.reload();
  await button(owner, 'כן, אני נתי').click();
  await owner.page.getByText(/^הקישור כבר נוצל/).waitFor();
  await owner.page.goto(`${url}#/admin/players`);
  await list.locator('img[src$="medals/dragon-head.webp"]').waitFor();
  await list.getByText('מחובר', { exact: true }).waitFor();
  await act('נעה', 'מדליה וצבע');
  const tops = await dialog
    .getByRole('list', { name: 'בחירת מדליה' })
    .getByRole('button')
    .evaluateAll((all) => all.slice(0, 3).map((b) => b.offsetTop));
  assert.equal(new Set(tops).size, 1, 'the medals in the dialog stand in rows, not in one column');
  await look(owner, 'a medal and a colour, to the owner');
  await medal(owner, 'קלשון').click();
  await button(owner, 'שמירה').click();
  await list.locator('img[src$="medals/trident.webp"]').waitFor();
  // Both ask first, with the focus on Cancel, and Cancel changes nothing.
  const asked = async (name, action, yes) => {
    await act(name, action);
    await owner.page.waitForFunction(() => document.activeElement?.textContent === 'ביטול');
    await look(owner, `${action}, asked`);
    await owner.page.keyboard.press('Enter');
    await dialog.waitFor({ state: 'hidden' });
    // The keyboard goes on from the player's menu, where the question began.
    await owner.page.waitForFunction(
      () => document.activeElement?.getAttribute('aria-haspopup') === 'menu',
    );
    await list.getByText(name).first().waitFor();
    await act(name, action);
    await dialog.getByRole('button', { name: yes, exact: true }).click();
  };
  await asked('נתי', 'ניתוק החשבון', 'ניתוק');
  await list.getByText('מחובר', { exact: true }).waitFor({ state: 'detached' });
  await asked('תמר', 'מחיקת השחקן', 'מחיקה');
  await list.getByText('תמר').waitFor({ state: 'detached' });
  await guest.page.reload();
  await title(guest, 'רק עוד צעד אחד');
  // The owner needs no link of their own.
  await owner.page.goto(`${url}#/my-medal`);
  await title(owner, 'איזה שחקן אתם?');
  await look(owner, 'who am I');
  await owner.page
    .getByRole('list', { name: 'איזה שחקן אתם?' })
    .getByRole('button', { name: 'מתן' })
    .click();
  await button(owner, 'כן, אני מתן').click();
  await title(owner, 'המדליה שלי');
  await medal(owner, 'שף').waitFor();
  step(
    'players: the owner gives a medal, disconnects an account and deletes who never played, asked first',
  );

  // ---- one link for everyone
  await owner.page.goto(`${url}#/admin/players`);
  await button(owner, 'קישור לכולם').click();
  const everyone = await dialog.locator('p[dir="ltr"]').innerText();
  assert.ok(everyone.startsWith(`${url}#/join/group/`), everyone);
  await look(owner, 'the link for everyone');
  await owner.page.keyboard.press('Escape');
  await owner.page.getByText('יש קישור לכולם שעדיין עובד').waitFor();
  const cousin = await open(PHONE, 'players, cousin', api);
  api.signsIn('noa');
  await cousin.page.goto(everyone);
  await title(cousin, 'איזה שחקן אתם?');
  await look(cousin, 'the link for everyone, opened');
  await button(cousin, 'כניסה עם Google').click();
  const who = cousin.page.getByRole('list', { name: 'איזה שחקן אתם?' });
  await who.getByRole('button', { name: 'נעה' }).click();
  assert.equal(await who.getByRole('button', { name: 'מתן' }).count(), 0, 'the owner is in');
  assert.equal(await who.getByRole('listitem').count(), 8);
  await look(cousin, 'who am I, of the free');
  await button(cousin, 'כן, אני נעה').click();
  await title(cousin, 'המדליה שלי');
  // It goes on working for the others, and says so to whoever is in.
  await cousin.page.goto(everyone);
  await title(cousin, 'שלום נעה');
  step('players: one link for the group, and each says which player they are');

  // ---- a manager
  await owner.page.reload();
  await act('נעה', 'מינוי לניהול השחקנים');
  assert.equal(
    await owner.page.evaluate(() => document.activeElement?.textContent),
    'ביטול',
    'this question too opens on Cancel',
  );
  await look(owner, 'naming a manager');
  await button(owner, 'למנות את נעה').click();
  await list.getByText('מחובר, בניהול השחקנים').waitFor();
  await look(owner, 'the list with a manager');
  await cousin.page.goto(`${url}#/my-medal`);
  await cousin.page.reload();
  await title(cousin, 'המדליה שלי');
  await cousin.page.getByRole('button', { name: 'תפריט' }).click();
  await cousin.page.getByRole('dialog').getByRole('link', { name: 'שחקנים ומדליות' }).click();
  await title(cousin, 'שחקנים ומדליות');
  await cousin.page.getByText('לא מחובר').first().waitFor();
  await look(cousin, 'the list, to a manager');
  await cousin.page.getByRole('button', { name: 'פעולות: מתן' }).click();
  assert.equal(
    await cousin.page.getByRole('menuitem', { name: 'מינוי לניהול השחקנים' }).count(),
    0,
    'a manager names nobody',
  );
  assert.equal(
    await cousin.page.getByRole('menuitem', { name: 'מחיקת השחקן' }).count(),
    0,
    'a manager deletes nobody',
  );
  await cousin.page.keyboard.press('Escape');
  await button(cousin, 'לבטל אותו').click();
  await button(cousin, 'לבטל אותו').waitFor({ state: 'detached' });
  // The results stay the admin's: every address of theirs shows a manager the players.
  await cousin.page.goto(`${url}#/admin/new`);
  await title(cousin, 'שחקנים ומדליות');
  await act('נעה', 'סיום הניהול');
  await list.getByText('מחובר, בניהול השחקנים').waitFor({ state: 'detached' });
  await cousin.page.reload();
  await title(cousin, 'המסך הזה פתוח רק לאדמין');
  await owner.page.goto(`${url}#/admin`);
  await button(owner, 'הצגת היומן').click();
  const log = owner.page.getByRole('region', { name: 'יומן השינויים' }).getByRole('listitem');
  await log.getByText(/^סיום ניהול השחקנים\d/).waitFor();
  await log
    .getByText(/^חשבון התחבר לשחקן\d/)
    .first()
    .waitFor();
  assert.equal(await log.getByText(/קוד חשבון|נעה/).count(), 0, 'nothing of who');
  await log.getByText(/^נמחק שחקן\d/).waitFor();
  assert.equal(await log.first().getByRole('button').count(), 0, 'nothing to undo');
  await noOverflow(owner.page, 'the log of the players');
  await log.first().scrollIntoViewIfNeeded();
  await look(owner, 'the log of the players');
  // The link that was cancelled lets nobody in: the guest was disconnected above.
  await guest.page.goto(everyone);
  await guest.page.getByText(/^הקישור כבר לא בתוקף/).waitFor();
  step('players: the owner names a manager, who has the players and never the results');
  await Promise.all([owner, guest, cousin].map(({ context }) => context.close()));
}
