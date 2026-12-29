// Browser smoke test: drives the built site in a real Chromium, on a desktop and on an
// emulated phone, in Hebrew and English.
//
//   npm run build && npm run e2e
//
// Requests to the site's server are answered by the real Worker, run here (api.mjs). Any
// other request that leaves localhost is refused and reported.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';
import { accessible } from './accessible.mjs';
import { admin } from './admin.mjs';
import { startApi } from './api.mjs';
import { counted } from './counted.mjs';
import { tour } from './tour.mjs';
import { crash } from './crash.mjs';
import { interactive } from './interactive.mjs';
import { moved } from './moved.mjs';
import { players } from './players.mjs';

const { version, api: API } = JSON.parse(
  await readFile(new URL('../../package.json', import.meta.url)),
);

const { SHOTS } = process.env;

async function main() {
  const server = await preview({ preview: { port: 0 }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  const api = await startApi(url);
  // The contexts whose requests are not answered here find no server at all, never the real one.
  const browser = await chromium.launch({
    args: ['--no-proxy-server', `--host-resolver-rules=MAP ${new URL(API).hostname} 127.0.0.1:9`],
  });
  const problems = [];
  const step = (name) => console.log(`ok  ${name}`);

  // `expected`: what the browser may complain of, where a step provokes it.
  const open = async (options, tag, server = api, expected = /^$/) => {
    const context = await browser.newContext({ acceptDownloads: true, ...options });
    // A broken step fails in seconds, not after Playwright's half-minute wait.
    context.setDefaultTimeout(15_000);
    await context.route(
      (target) => target.hostname !== 'localhost',
      (route) => {
        problems.push(`${tag}: request to another host ${route.request().url()}`);
        return route.abort();
      },
    );
    await context.route(`${API}/**`, server.answer);
    // Anything the Content Security Policy blocks is a bug.
    await context.exposeFunction('__cspViolation', (what) =>
      problems.push(`${tag}: blocked by the CSP: ${what}`),
    );
    await context.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (e) =>
        window.__cspViolation(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile ?? ''}`),
      ),
    );
    // The tour opens over a first visit; it has a step of its own.
    await context.addInitScript(() => localStorage.setItem('fantazy-statistics:tour', 'true'));
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(`${tag}: ${error.message}`));
    page.on(
      'console',
      (m) =>
        m.type() === 'error' &&
        !expected.test(m.text()) &&
        problems.push(`${tag}: console ${m.text()}`),
    );
    return { context, page };
  };
  const noOverflow = async (page, where) => {
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(extra <= 0, `${where}: the page is ${extra}px wider than the screen`);
  };
  // Every picture on the page has loaded: a wrong path would leave a hole, not an error.
  const noBrokenPictures = async (page, where) => {
    await page.evaluate(() =>
      document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')),
    );
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    const broken = await page.evaluate(() =>
      [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src),
    );
    assert.deepEqual(broken, [], `${where}: every picture loads`);
  };
  const download = async (page, item) => {
    await page.getByRole('button', { name: /^(שיתוף|Share)$/ }).click();
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: item }).click(),
    ]);
    return readFile(await file.path());
  };

  // ---------- Desktop, Hebrew ----------
  const desktop = async () => {
    const { context: desk, page } = await open(
      { viewport: { width: 1280, height: 800 }, locale: 'he-IL' },
      'desktop',
    );
    await page.goto(url);
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
    const policy = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    assert.match(policy ?? '', /default-src 'none'.*script-src 'self'/, 'the page carries its CSP');
    await page.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
    await page.getByRole('link', { name: `v${version}` }).waitFor();
    assert.match(page.url(), /#\/$/);
    await noBrokenPictures(page, 'home');
    const families = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
    });
    for (const family of ['Title', 'Label', 'Text'])
      assert.ok(families.join().includes(`Hall ${family}`), `the ${family} typeface is in use`);
    step('desktop: home in Hebrew, right to left, with the version, typefaces and pictures');

    // What a chat shows for the site's link, and the credits its fonts and drawings require.
    for (const key of ['og:url', 'og:title', 'og:description', 'og:image:width', 'og:image:height'])
      assert.equal(await page.locator(`meta[property="${key}"][content]`).count(), 1, key);
    assert.equal(await page.locator('meta[name="twitter:card"]').count(), 1);
    assert.equal(await page.locator('head > title').count(), 1);
    const card = await page.locator('meta[property="og:image"]').getAttribute('content');
    assert.match(card ?? '', /^https:\/\/pantheon\.mey-apps\.workers\.dev\//);
    const cardFile = await page.request.get(url + new URL(card ?? '').pathname.slice(1));
    assert.equal(cardFile.headers()['content-type'], 'image/jpeg');
    assert.ok((await cardFile.body()).length < 300_000, 'light enough for a WhatsApp preview');
    await page.getByRole('link', { name: `v${version}` }).click();
    await page.getByRole('heading', { level: 1, name: 'אודות' }).waitFor();
    const save = async (kind) => {
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: kind }).click(),
      ]);
      return (await readFile(await file.path())).toString('utf8');
    };
    const data = JSON.parse(await save('JSON'));
    assert.equal(data.seasons.flatMap((s) => s.results).length, 101, 'every result there is');
    const book = await save('אקסל');
    assert.ok(book.startsWith('PK') && book.includes('rightToLeft="1"'), 'a right-to-left book');
    assert.equal(book.split('<row ').length - 1, 101 + 1 + data.players.length + 1);
    const licences = await page.getByRole('link', { name: 'רישיונות' }).getAttribute('href');
    const text = await (await page.request.get(new URL(licences ?? '', url).href)).text();
    assert.match(text, /game-icons\.net[\s\S]*GNU GENERAL PUBLIC LICENSE[\s\S]*SIL OPEN FONT/);
    step('desktop: the link card is served; the page about the site has the data and licences');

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
    await page
      .getByRole('group', { name: 'תחרות' })
      .getByRole('button', { name: 'מונדיאל' })
      .click();
    await page.getByRole('img', { name: /מונדיאל/ }).waitFor();
    step('desktop: rank lines chart draws, picks several players and switches competition');

    // time runs left to right in Hebrew too, and the axis zooms and resets
    await page
      .getByRole('group', { name: 'תחרות' })
      .getByRole('button', { name: 'אלופות' })
      .click();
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

    await page.getByRole('navigation').getByRole('link', { name: 'בית' }).click();
    await page.getByRole('region', { name: 'האלופים המכהנים' }).waitFor();

    assert.equal(
      await page
        .getByRole('region', { name: 'האלופים המכהנים' })
        .locator('a[href^="#/season/"]')
        .filter({ hasText: /אלופות|מונדיאל|יורו|ליגת העל/ })
        .count(),
      4,
    );
    const legends = page
      .locator('#medals-title')
      .locator('xpath=ancestor::section')
      .locator('tbody tr');
    assert.ok((await legends.count()) >= 8, 'the whole table, not only the top three');
    assert.match(await legends.first().innerText(), /מתן/, 'the leader comes first');
    step('desktop: four reigning champions and the legends table');

    // a mouse over a trophy of the opening picture turns it and names its holder, and stays so
    // on the way to the name; a press opens the season
    const trophy = page
      .getByRole('group', { name: 'הגביעים' })
      .getByRole('link', { name: 'מונדיאל', exact: true });
    await trophy.hover();
    const holder = page.getByRole('link', { name: /אלוף מונדיאל 2026/ }).first();
    await holder.waitFor();
    assert.match(await holder.innerText(), /מתן/);
    const heroTurning = (yes) =>
      page.waitForFunction(
        ([el, wanted]) => el?.parentElement?.hasAttribute('data-turning') === wanted,
        [heroTrophy, yes],
      );
    const heroTrophy = await trophy.elementHandle();
    await heroTurning(true);
    await heroTurning(false);
    await holder.hover();
    assert.match(await holder.innerText(), /מתן/, 'the name stays when the mouse goes to it');
    await trophy.click();
    await page.getByRole('dialog', { name: 'מונדיאל 2026' }).waitFor();
    await page.keyboard.press('Escape');
    step('desktop: a trophy in the picture turns under the mouse and says who holds it');

    // what can be pressed says so: an arrow on every line, and light where the pointer is
    assert.equal(
      await legends.locator('.go').count(),
      await legends.count(),
      'an arrow on each row',
    );
    const cup = page.getByRole('region', { name: 'האלופים המכהנים' }).locator('a.shine').first();
    await cup.hover();
    await page.waitForFunction(
      (el) =>
        el?.style.getPropertyValue('--light-x') !== '' &&
        getComputedStyle(el.querySelector('.metal') ?? el).transform !== 'none',
      await cup.elementHandle(),
    );
    // Dragged aside it turns, which is not a press; let go, it comes back to rest.
    const metal = cup.locator('.metal');
    const trophyBox = await metal.elementHandle();
    const turning = (yes) =>
      page.waitForFunction(
        ([el, wanted]) => el?.hasAttribute('data-turning') === wanted,
        [trophyBox, yes],
      );
    await turning(true); // by itself, once, as it comes into view
    await turning(false);
    const box = await metal.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + 60, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 160, box.y + 84, { steps: 5 });
    await turning(true);
    await page.mouse.up();
    await turning(false);
    assert.equal(await page.getByRole('dialog').count(), 0, 'turning it opens nothing');
    // Caught while it is still turning too, when the browser would rather drag the link away.
    await page.evaluate(() => {
      window.carried = 0;
      window.addEventListener('dragstart', (e) =>
        setTimeout(() => (window.carried += e.defaultPrevented ? 0 : 1)),
      );
    });
    await page.mouse.move(box.x + 60, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + 82, { steps: 10 });
    await page.mouse.up();
    await turning(true);
    await page.mouse.move(box.x + 60, box.y + 120);
    await page.mouse.down();
    await page.mouse.move(box.x + 160, box.y + 122, { steps: 50 });
    await turning(true);
    await page.mouse.up();
    await turning(false);
    assert.equal(await page.evaluate(() => window.carried), 0, 'the link is not dragged away');
    step('desktop: rows carry an arrow, and a trophy turns to the pointer and catches light');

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
    await page.getByRole('link', { name: 'לעונה המלאה' }).click();
    await page.getByRole('heading', { level: 1, name: /ליגת האלופות\s*25\/26/ }).waitFor();
    assert.match(page.url(), /#\/season\/22$/);
    await page.keyboard.press('ArrowLeft'); // the way the arrow beside the earlier season points
    await page.getByRole('heading', { level: 1, name: /24\/25/ }).waitFor();
    await page.getByRole('link', { name: 'עונה קודמת: 23/24' }).click();
    await page.getByRole('heading', { level: 1, name: /23\/24/ }).waitFor();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('heading', { level: 1, name: /24\/25/ }).waitFor();
    const wayBack = page.getByRole('navigation', { name: 'הדרך חזרה' }).getByRole('link');
    assert.equal(await wayBack.innerText(), 'חזרה לעונות');
    step(
      'desktop: the years beside their podium, a season, and the ones on either side of its year',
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
    step(
      'desktop: the podium shows a trophy only for a place on record, and it opens the champion',
    );

    await page.getByRole('button', { name: 'הוכחה' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await dialog.getByRole('img').waitFor();
    await dialog.getByRole('status').waitFor({ state: 'detached' });
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    step('desktop: the proof opens in a dialog, loads past its spinner, Esc closes it');

    const sheet = (await download(page, /טבלה לאקסל/)).toString('utf8');
    assert.ok(sheet.startsWith('PK') && sheet.includes('Shark Tank'), 'a spreadsheet file');
    assert.equal(sheet.split('<row ').length - 1, 7);
    const png = await download(page, /תמונה לשיתוף/);
    assert.deepEqual([...png.subarray(1, 4)], [0x50, 0x4e, 0x47], 'a PNG file');
    step('desktop: downloads: a season as a spreadsheet and as a picture');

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
    await page.getByRole('heading', { level: 1, name: /25\/26/ }).waitFor();
    await page.waitForFunction((y) => Math.abs(window.scrollY - y) < 3, place);
    assert.equal(await page.getByRole('dialog').count(), 0, 'the card is not open again');
    await row.click();
    await toMatan.click();
    await page.getByRole('heading', { level: 1, name: 'מתן' }).waitFor();
    step("desktop: a player's card, their page, and the way back to the very place");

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
      await page.getByRole('button', { name: 'תחרויות בחישוב' }).click();
      await counts('ליגת העל').waitFor();
    };
    await openCounted();
    assert.equal(await chosen(), 3);
    assert.ok(
      !(await counts('ליגת העל').isChecked()),
      'the Israeli league is not counted at first',
    );
    await counts('ליגת העל').check();
    await page.getByRole('button', { name: 'חזרה לברירת המחדל' }).click();
    assert.ok(!(await counts('ליגת העל').isChecked()), 'and back to the default');
    await counts('ליגת העל').check();
    await page.getByRole('button', { name: 'סיום' }).click();
    await page.getByRole('button', { name: 'תחרויות בחישוב: 4 מתוך 4' }).waitFor();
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
    await page.waitForTimeout(100);
    const before = await page.evaluate(() => window.scrollY);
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
      [
        'על קוצו של יוד',
        ['קרב על כל נקודה', 'היריבות הגדולה', 'הלב השבור', 'העונה הגדולה בלי תואר'],
      ],
    ]) {
      await page.getByRole('button', { name: tab, exact: true }).click();
      for (const label of labels)
        await page.getByRole('link', { name: new RegExp(label) }).waitFor();
    }
    step('desktop: a chapter at a time, and back from a record returns to the same place');

    const closest = page.getByRole('link', { name: /הלב השבור/ });
    assert.match(await closest.innerText(), /עם מתן/);
    await closest.click();
    await page.getByRole('link', { name: 'לעונה המלאה' }).click();
    await page.waitForURL(/#\/season\/4$/);
    await page.goBack();
    await openCounted();
    for (const name of ['ליגת האלופות', 'מונדיאל', 'יורו', 'ליגת העל'])
      await counts(name).uncheck();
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
    step(
      'desktop: a record leads to its season and names the runner-up; no competition, no figures',
    );

    await page.goto(`${url}#/player/2/ligat-haal`);
    await page.getByRole('img', { name: /ליגת העל/ }).waitFor();
    step('desktop: a player address can open the career on a competition');
    await page.goto(`${url}#/records`);
    await page.getByRole('heading', { level: 1, name: 'שיאים' }).waitFor();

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
    assert.equal(
      await menu.getByText('English').count(),
      0,
      'the language is in the settings alone',
    );
    await menu.getByRole('link', { name: 'מדריך' }).click();
    const tour = page.getByRole('dialog', { name: 'מדריך' });
    await tour.getByRole('heading', { name: 'מי מחזיק בגביע' }).waitFor();
    await page.keyboard.press('Escape');
    await page.waitForURL(/#\/$/);
    await tour.waitFor({ state: 'detached' });
    await settings();
    step('desktop: the guide opens from the menu, and Esc leaves it');
    await page.getByRole('group', { name: 'שפה' }).getByRole('button', { name: 'English' }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'ltr');
    await page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor();
    await page.goto(`${url}#/records`);
    await page.getByRole('heading', { level: 1, name: 'Records' }).waitFor();
    await page.reload();
    await page.getByRole('heading', { level: 1, name: 'Records' }).waitFor();
    step('desktop: English, left to right, remembered after a reload');

    await desk.close();
  };

  // ---------- The server ----------
  const theServer = async () => {
    const { context: live, page: fresh } = await open({ locale: 'he-IL' }, 'server');
    await fresh.goto(`${url}#/season/22`);
    const champion = fresh.locator('tbody tr').first();
    await champion.getByText('Shark Tank').waitFor();
    api.sql("UPDATE results SET team = 'Whale Tank' WHERE season_id = 22 AND rank = 1");
    // The site was in the background and comes back: the new result shows with no reload.
    await fresh.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await champion.getByText('Whale Tank').waitFor();
    step('server: a change on the server shows when the reader comes back to the page');

    // The address of a season entered after the copy on this device.
    api.sql(
      "INSERT INTO seasons (id, competition, year) VALUES (77, 'euro', 2028)",
      "INSERT INTO results VALUES (77, 4, 1, 300, 'FC Later', NULL)",
    );
    const { context: old, page: late } = await open({ locale: 'he-IL' }, 'server, new season');
    await late.goto(`${url}#/season/77`);
    await late.getByRole('heading', { level: 1, name: /2028/ }).waitFor();
    assert.match(late.url(), /#\/season\/77$/);
    await noBrokenPictures(late, 'a season from the server');
    await old.close();
    step('server: the address of a new season opens on a device that has an older copy');

    // The server is down: the last copy this device got, not the one built into the site.
    await live.unroute(`${API}/**`);
    await live.route(`${API}/**`, (route) => route.fulfill({ status: 503, body: '{}' }));
    const reported = problems.length;
    await fresh.reload();
    await champion.getByText('Whale Tank').waitFor();
    // The browser itself reports the failed request; nothing else may go wrong.
    assert.ok(problems.splice(reported).every((p) => /Failed to load resource/.test(p)));
    await live.close();
    api.reset();
    step('server: when it is down, the last copy this device got is shown');
  };

  // ---------- Offline ----------
  const withoutNetwork = async () => {
    // A context of its own: request interception would bypass the service worker.
    const offline = await browser.newContext({ locale: 'en-US' });
    const off = await offline.newPage();
    off.on('pageerror', (error) => problems.push(`offline: ${error.message}`));
    await off.goto(url);
    await off.evaluate(() => navigator.serviceWorker.ready);
    await off.reload();
    await off.waitForFunction(() => navigator.serviceWorker.controller !== null);
    // What the server sent before the connection was lost: the league with one name changed.
    await off.evaluate(async (league) => {
      localStorage.setItem('fantazy-statistics:league', JSON.stringify(league));
    }, api.changed('Offline Tank'));
    // Players change their medals: one not seen before is saved when it is first shown.
    await off.reload();
    await off.waitForFunction(async () => {
      const shown = [...document.querySelectorAll('img[src*="/medals/"]')].map((img) => img.src);
      const saved = await Promise.all(shown.map((src) => caches.match(src)));
      return shown.length >= 9 && saved.every(Boolean);
    });
    await offline.setOffline(true);
    await off.reload();
    await off.getByRole('heading', { level: 1, name: 'Hall of Fame' }).waitFor();
    const fonts = await off.evaluate(async () => {
      const faces = await document.fonts.load('16px "Hall Title"', 'אבג');
      const saved = await (await caches.open('hall-of-fame-v2')).keys();
      return { loaded: faces.length, saved: saved.filter((r) => r.url.endsWith('.woff2')).length };
    });
    assert.ok(fonts.loaded > 0 && fonts.saved > 0, `fonts work offline: ${JSON.stringify(fonts)}`);
    // Screens never opened while online have their pictures too.
    for (const hash of [
      '',
      '#/season/22',
      '#/season/17',
      '#/seasons',
      '#/players',
      '#/player/4',
      '#/records',
      '#/duel/4/2',
    ]) {
      await off.goto(url + hash);
      await off.locator('h1').first().waitFor();
      await noBrokenPictures(off, `offline ${hash || 'home'}`);
      if (hash === '#/season/22') await off.getByText('Offline Tank').first().waitFor();
    }
    await offline.close();
    step('offline: opens from the saved copy, fonts and pictures included');
  };

  // ---------- Security ----------
  const security = async () => {
    // A context of its own: these steps provoke the errors the others treat as failures.
    const hostile = await browser.newContext({ locale: 'he-IL' });
    hostile.setDefaultTimeout(15_000);
    await hostile.addInitScript(() => localStorage.setItem('fantazy-statistics:tour', 'true'));
    const evil = await hostile.newPage();
    const dialogs = [];
    evil.on('dialog', (d) => {
      dialogs.push(d.message());
      return d.dismiss();
    });
    const crashes = [];
    evil.on('pageerror', (error) => crashes.push(error.message));

    // Saved choices as an older release, or a hand, could have left them.
    await evil.addInitScript(() => {
      localStorage.setItem('fantazy-statistics:language', '"<img src=x onerror=alert(1)>"');
      localStorage.setItem('fantazy-statistics:look', '{"__proto__":{"polluted":true}}');
      localStorage.setItem('fantazy-statistics:opened', '{"length":1e9}');
      localStorage.setItem('fantazy-statistics:quiz-best', '"<b>9</b>"');
      localStorage.setItem('fantazy-statistics:records-filter', '"not a list"');
      localStorage.setItem(
        'fantazy-statistics:league',
        '{"revision":99,"players":[{"id":1,"name":{"he":"<img src=x onerror=alert(1)>"}}]}',
      );
    });
    await evil.goto(url);
    await evil.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
    assert.equal(await evil.evaluate(() => ({}).polluted), undefined, 'no prototype pollution');
    step('security: tampered saved choices fall back to the defaults');

    await evil.goto(`${url}#/season/<img src=x onerror=alert(1)>`);
    await evil.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
    assert.match(evil.url(), /#\/$/, 'an address with markup is shown as home');
    await evil.goto(`${url}#/player/javascript:alert(1)`);
    await evil.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
    step('security: addresses with markup or scripts open home');

    const html = await evil.evaluate(() => {
      try {
        document.body.insertAdjacentHTML('beforeend', '<b>x</b>');
        return 'allowed';
      } catch {
        return 'blocked';
      }
    });
    assert.equal(html, 'blocked', 'Trusted Types stop writing HTML from script');
    const script = await evil.evaluate(() => {
      const s = document.createElement('script');
      try {
        s.src = 'data:text/javascript,alert(1)';
        return 'allowed';
      } catch {
        return 'blocked';
      }
    });
    assert.equal(script, 'blocked', 'Trusted Types stop script addresses');
    step('security: the page refuses to write HTML or load scripts from strings');

    await hostile.route('**/proofs/**', (route) => route.abort());
    await evil.goto(`${url}#/season/22`);
    await evil.getByRole('button', { name: 'הוכחה' }).click();
    await evil.getByText('התמונה לא נטענה').waitFor();
    step('security: a proof that fails to load says so instead of spinning');

    assert.deepEqual(dialogs, [], 'nothing opened a dialog');
    assert.deepEqual(crashes, [], 'nothing crashed');
    await hostile.close();
  };

  // ---------- Phone, both languages ----------
  const phoneIn = async (locale) => {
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

    // On every phone the name and the way in do not meet.
    for (const width of [320, 360, 381, 390]) {
      await phone.setViewportSize({ width, height: 700 });
      const [brand, way] = await phone
        .getByRole('banner')
        .locator('a[href="#/"] > span, a[href="#/my-medal"]')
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
          el.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
          );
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

    // The way in is in the header, and the menu is a small list inside the screen.
    await phone
      .getByRole('banner')
      .getByRole('link', { name: /^(כניסה|Sign in)$/ })
      .waitFor();
    await phone.getByRole('button', { name: /תפריט|Menu/ }).click();
    const sheet = phone.getByRole('dialog', { name: /תפריט|Menu/ });
    await sheet.getByRole('link').last().waitFor();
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
    await phone.waitForTimeout(150);
    const place = await phone.evaluate(() => window.scrollY);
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
  };

  // Each part has its own browser context, so they run side by side, a few at a time. The
  // server's part changes the league everyone else reads, and runs alone.
  const play = {
    url,
    api,
    open,
    step,
    noOverflow,
    noBrokenPictures,
    readDownload: async (f) => readFile(await f.path()),
    // To look at the screens: SHOTS=<folder> npm run e2e
    shot: SHOTS && ((page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` })),
  };
  await Promise.all([desktop(), phoneIn('he-IL'), phoneIn('en-US'), withoutNetwork()]);
  await Promise.all([interactive(play), security(), admin(play), players(play)]);
  await Promise.all([accessible(play), crash(play), counted(play), tour(play)]);
  await moved({ browser, step });
  await theServer();

  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('all good');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
