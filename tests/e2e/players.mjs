// Players and medals: the owner adds a player and sends personal links, and a player on a phone
// of their own signs in with one and changes their medal, which is all they can do.

import assert from 'node:assert/strict';
import { startApi } from './api.mjs';

export async function players({ url, open, step, noOverflow, noBrokenPictures, shot }) {
  const api = await startApi(url);
  const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
  // Opening a link that was used is refused, and the browser says so in its console.
  const owner = await open({ ...phone, locale: 'he-IL' }, 'players, owner', api, /status of 404/);
  const guest = await open({ ...phone, locale: 'he-IL' }, 'players, player', api);
  const look = async ({ page }, name) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await noOverflow(page, `players ${width}: ${name}`);
    }
    await noBrokenPictures(page, `players: ${name}`);
    await shot?.(page, name);
  };
  const button = ({ page }, name) => page.getByRole('button', { name, exact: true });
  const title = ({ page }, name) => page.getByRole('heading', { level: 1, name }).waitFor();
  const medal = ({ page }, name) => page.getByRole('button', { name, exact: true });

  // ---- the owner comes in
  await owner.page.goto(`${url}#/admin/players`);
  await button(owner, 'כניסה עם Google').click();
  await title(owner, 'נכנסתם, אבל בלי הרשאת ניהול');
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
  await dialog.getByLabel('שם בעברית').fill('תמר');
  assert.equal(await button(owner, 'הוספת השחקן').isDisabled(), true, 'a name and a medal first');
  await dialog.getByLabel('שם באנגלית').fill('Tamar');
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
    if (hash === '#/player/10') await shot?.(owner.page, 'their page');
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
  assert.equal(await button(guest, 'לענוד את המדליה').count(), 0, 'nothing to save yet');
  await medal(guest, 'דרקון').click();
  await look(guest, 'choosing');
  await button(guest, 'לענוד את המדליה').click();
  await guest.page.waitForURL(/#\/player\/2$/);
  await guest.page.locator('header img[src$="medals/dragon-head.webp"]').waitFor();
  await look(guest, 'worn');
  // Nothing of the owner's opens for them, and the way back to the medals is in the menu.
  await guest.page.goto(`${url}#/admin/players`);
  await title(guest, 'נכנסתם, אבל בלי הרשאת ניהול');
  await guest.page.getByRole('button', { name: 'תפריט' }).click();
  await guest.page.getByRole('dialog').getByRole('link', { name: 'המדליה שלי' }).click();
  await title(guest, 'המדליה שלי');
  await guest.page.getByRole('button', { name: 'תפריט' }).click();
  assert.equal(
    await guest.page.getByRole('dialog').getByRole('link', { name: 'ניהול' }).count(),
    0,
  );
  await guest.page.keyboard.press('Escape');
  step('players: a personal link connects a player, who changes their own medal and no more');

  // ---- everyone sees it, and the link is spent
  await owner.page.reload();
  await button(owner, 'כן, אני נתי').click();
  await owner.page.getByText(/^הקישור כבר נוצל/).waitFor();
  await owner.page.goto(`${url}#/admin/players`);
  await list.locator('img[src$="medals/dragon-head.webp"]').waitFor();
  await list.getByText('מחובר', { exact: true }).waitFor();
  await act('נעה', 'החלפת מדליה');
  await medal(owner, 'קלשון').click();
  await button(owner, 'לענוד את המדליה').click();
  await list.locator('img[src$="medals/trident.webp"]').waitFor();
  await act('נתי', 'ניתוק החשבון');
  await list.getByText('מחובר', { exact: true }).waitFor({ state: 'detached' });
  await act('תמר', 'הסרת השחקן');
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
  step('players: the owner gives a medal, disconnects an account and removes who never played');
  await Promise.all([owner.context.close(), guest.context.close()]);
}
