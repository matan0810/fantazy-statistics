// The whole site on a phone, in both languages: it fits, and a finger does what a mouse does.

import assert from 'node:assert/strict';
import { devices } from 'playwright';
import { noOverflow, settled } from '../lib.mjs';

export const run = (site) => Promise.all(['he-IL', 'en-US'].map((locale) => phone(site, locale)));

async function phone({ url, open, step }, locale) {
  const { context, page: phone } = await open(
    { ...devices['iPhone 13'], locale },
    `phone ${locale}`,
  );
  for (const hash of [
    '',
    '#/season/22',
    '#/season/17',
    '#/seasons',
    '#/players',
    '#/player/4',
    '#/player/9',
    '#/player/4/seasons',
    '#/player/4/ucl',
    '#/player/8/rivals',
    '#/lines',
    '#/records',
    '#/records/margins',
    '#/about',
    '#/settings',
    '#/how-to-use',
  ]) {
    await phone.goto(url + hash);
    await phone.locator('h1').first().waitFor();
    await noOverflow(phone, `${locale} ${hash || 'home'}`);
  }
  // The page clips what sticks out, so the longest names are measured on the narrowest phone.
  const size = phone.viewportSize();
  await phone.setViewportSize({ width: 320, height: 700 });
  for (const id of [4, 8]) {
    await phone.goto(`${url}#/player/${id}`);
    await phone.waitForFunction(() => {
      const box = document.querySelector('h1')?.getBoundingClientRect();
      return box && box.left >= 0 && box.right <= innerWidth;
    });
  }
  if (size) await phone.setViewportSize(size);
  await phone.goto(url);
  await phone.getByRole('navigation').getByRole('link').nth(3).click();
  await phone.waitForURL(/#\/records$/);
  assert.match(phone.url(), /#\/records$/);
  // The rooms stay at the bottom of the screen, and the end of the page is not under them.
  await phone.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await phone.waitForFunction(() => {
    const bar = document.querySelector('header nav')?.getBoundingClientRect();
    const last = [...document.querySelectorAll('footer a')].at(-1)?.getBoundingClientRect();
    return bar && last && Math.abs(bar.bottom - innerHeight) < 2 && last.bottom <= bar.top;
  });
  step(`phone ${locale}: every screen fits the width, the bar of rooms navigates`);

  // An old season in the address: its year is brought into sight over the podium.
  await phone.goto(`${url}#/seasons/ucl/4`);
  await phone.waitForFunction(() => {
    const year = document.querySelector('main ul [aria-pressed="true"]')?.getBoundingClientRect();
    return year && year.left >= 0 && year.right <= innerWidth;
  });
  step(`phone ${locale}: the years are a strip, and the one shown is in sight`);

  // On every phone the name and what is at the other end do not meet.
  for (const width of [320, 360, 381, 390]) {
    await phone.setViewportSize({ width, height: 700 });
    const [brand, way] = await phone
      .getByRole('banner')
      .locator('a[href="#/"] > span, [data-tour="counted"]')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const room = Math.max(way.left - brand.right, brand.left - way.right);
    assert.ok(room >= 6, `${width}px: the header has room for both, ${room}px apart`);
  }

  // Also on the widest screen that has the bar.
  await phone.setViewportSize({ width: 740, height: 360 });
  const tall = await phone.locator('header nav').boundingBox();
  assert.ok(tall && tall.height > 55, 'the bar of rooms has its height');
  if (size) await phone.setViewportSize(size);

  // The name leads to the top of the page it is on, and a resting finger opens no phone menu.
  await phone.goto(url);
  await phone.locator('main .metal img').first().waitFor();
  await phone.evaluate(() => window.scrollTo(0, 900));
  await phone.waitForFunction(() => window.scrollY > 800);
  await phone.getByRole('banner').getByRole('link').first().tap();
  await phone.waitForFunction(() => window.scrollY === 0);
  const opens = (selector) =>
    phone
      .locator(selector)
      .first()
      .evaluate((el) => {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
        return el.dispatchEvent(
          new PointerEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            pointerType: 'touch',
          }),
        );
      });
  assert.equal(await opens('main .metal img'), false, 'no phone menu on a trophy');
  assert.equal(await opens('h1'), true, 'text can still be copied');
  step(`phone ${locale}: the name leads to the top, and a resting finger opens nothing`);

  // The menu is a small list inside the screen, and the way in is first in it.
  await phone.getByRole('button', { name: /תפריט|Menu/ }).click();
  const sheet = phone.getByRole('dialog', { name: /תפריט|Menu/ });
  await sheet
    .getByRole('link')
    .first()
    .and(sheet.getByRole('link', { name: /^(התחברות|Sign in)$/ }))
    .waitFor();
  await phone.waitForFunction(() => {
    const box = document.querySelector('dialog[open]')?.getBoundingClientRect();
    return box && box.left >= 0 && box.right <= innerWidth && box.width < innerWidth * 0.7;
  });
  await sheet.getByRole('link').last().click();
  await phone.waitForURL(/#\/about$/);
  await sheet.waitFor({ state: 'hidden' });
  step(`phone ${locale}: the menu is small, and closes on the way to a page`);

  // A finger slides along the rank lines, and the nearest result follows it.
  await phone.goto(`${url}#/lines`);
  const lines = phone.locator('svg[role=img]');
  await lines.scrollIntoViewIfNeeded();
  const area = await lines.boundingBox();
  assert.ok(area);
  const touch = await phone.context().newCDPSession(phone);
  const finger = (type, part) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: area.x + area.width * part, y: area.y + 90 }],
    });
  const link = phone.getByRole('link', { name: /לעמוד העונה|Open the season/ });
  await finger('touchStart', 0.3);
  await finger('touchMove', 0.4);
  await finger('touchMove', 0.45);
  await link.waitFor();
  const first = await link.getAttribute('href');
  assert.equal(
    await lines
      .locator('[data-active] path[pathLength]')
      .first()
      .evaluate((line) => getComputedStyle(line).strokeDashoffset),
    '0px',
    'the line under the finger is whole at once',
  );
  await finger('touchMove', 0.8);
  await phone.waitForFunction(
    (was) => document.querySelector('a[href^="#/season/"]')?.getAttribute('href') !== was,
    first,
  );
  await finger('touchEnd');
  await link.click();
  await phone.waitForURL(/#\/season\/\d+$/);
  step(`phone ${locale}: a finger along the rank lines shows each season, and opens one`);

  // The share menu opens inside the screen, wherever its button sits.
  for (const hash of ['#/season/22', '#/']) {
    await phone.goto(url + hash);
    await phone.getByRole('button', { name: /^(שיתוף|Share)$/ }).click();
    const box = await phone.getByRole('menu').boundingBox();
    const width = phone.viewportSize()?.width ?? 0;
    assert.ok(
      box && box.x >= 0 && box.x + box.width <= width,
      `${locale} ${hash}: the menu fits the screen (${JSON.stringify(box)})`,
    );
    await phone.keyboard.press('Escape');
    // With the button at the end of the screen, over the bar of the rooms, it opens upwards.
    const share = phone.getByRole('button', { name: /^(שיתוף|Share)$/ });
    // Its part of the page may still be arriving, and a click on what moves scrolls the page.
    await share.evaluate(async (el) => {
      for (let still = 0; still < 10;) {
        const off = el.getBoundingClientRect().bottom - (innerHeight - 90);
        const arriving = document.getAnimations().some((a) => a.effect?.target?.contains(el));
        still = !arriving && Math.abs(off) < 2 ? still + 1 : 0;
        window.scrollBy({ top: off, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
      }
    });
    await share.click();
    const up = await phone.getByRole('menu').boundingBox();
    const bar = await share.boundingBox();
    assert.ok(up && bar && up.y > 0 && up.y + up.height <= bar.y, `${hash}: it opens upwards`);
    await phone.keyboard.press('Escape');
  }
  step(`phone ${locale}: the share menu opens inside the screen`);
  await phone.goto(`${url}#/records/margins`);
  await phone.locator('h1').first().waitFor();

  // The phone's own back (a swipe or the system key) returns to the same place.
  // Bring a record card into view first: a tap on something off screen would scroll to it.
  const card = phone.getByRole('link', {
    name: /Best season without the title|העונה הגדולה בלי תואר/,
  });
  await card.scrollIntoViewIfNeeded();
  const place = await settled(phone);
  assert.ok(place > 100, 'the card is well down the page');
  await card.tap();
  await phone.getByRole('link', { name: /לעונה המלאה|See the full season/ }).tap();
  await phone.waitForURL(/#\/season\/\d+$/);
  await phone.goBack();
  await phone.waitForURL(/#\/records\/margins$/);
  await phone.waitForFunction((y) => Math.abs(window.scrollY - y) < 3, place);
  step(`phone ${locale}: back returns to the same place on the page`);

  // A finger turns the seasons as pages: to the later one, which is on the right.
  const swiper = await context.newCDPSession(phone);
  const [fromX, toX] = [260, 120];
  const at = (x) => [{ x, y: 300 }];
  const swipe = async () => {
    const send = (type, touchPoints) =>
      swiper.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', at(fromX));
    await send('touchMove', at(toX));
    await send('touchEnd', []);
  };
  await phone.goto(`${url}#/season/4`);
  await phone.getByRole('heading', { level: 1, name: /15\/16/ }).waitFor();
  await swipe();
  await phone.getByRole('heading', { level: 1, name: /16\/17/ }).waitFor();
  await phone.goto(`${url}#/seasons/ucl/4`);
  const chosen = phone.locator('main ul [aria-pressed="true"]');
  await chosen.filter({ hasText: '15/16' }).waitFor();
  await swipe();
  await chosen.filter({ hasText: '16/17' }).waitFor();
  step(`phone ${locale}: a swipe turns to the next season, on its page and in the room`);
  await context.close();
}
