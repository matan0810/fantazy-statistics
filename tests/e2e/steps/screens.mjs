// Every screen, by day and in the dark, on a desktop and a phone, passes axe-core's rules:
// contrast, names, roles, headings, landmarks. It also fits the width, down to the smallest phones.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { noOverflow } from '../lib.mjs';

const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

// Add each new screen here.
const SCREENS = [
  '',
  '#/seasons',
  '#/season/22',
  '#/season/17',
  '#/players',
  '#/player/4',
  '#/player/4/seasons',
  '#/player/4/ucl',
  '#/player/8/rivals',
  '#/lines',
  '#/records',
  '#/records/margins',
  '#/records/stories',
  '#/records/leaders',
  '#/duel/4/2',
  '#/quiz',
  '#/about',
  '#/settings',
  '#/how-to-use',
];

// Nothing in the header is cut by the screen's edge, and nothing covers anything else.
export async function headerFits(page, where) {
  const wrong = await page.evaluate(() => {
    const parts = [...document.querySelectorAll('#root > header :is(a, button)')]
      .map((el) => ({ name: el.textContent.trim(), el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0);
    const cut = parts.filter(
      ({ el, box }) =>
        box.left < 0 ||
        box.right > innerWidth ||
        [el, ...el.querySelectorAll('span')].some((e) => e.scrollWidth > e.clientWidth + 1) ||
        // A medal that is squeezed is no longer round.
        [...el.querySelectorAll('img')].some((e) => e.offsetWidth < e.offsetHeight - 6),
    );
    const covered = parts.filter(({ box: a }, i) =>
      parts
        .slice(i + 1)
        .some(
          ({ box: b }) =>
            a.left < b.right - 1 &&
            b.left < a.right - 1 &&
            a.top < b.bottom - 1 &&
            b.top < a.bottom - 1,
        ),
    );
    return [...cut.map((p) => `cut: ${p.name}`), ...covered.map((p) => `covered: ${p.name}`)];
  });
  assert.deepEqual(wrong, [], `${where}: the header`);
}

// The page clips what sticks out sideways, so words that do are looked for. A chart that is
// turned to, a strip that scrolls and a table for screen readers may hold more than they show.
async function wordsFit(page, where) {
  const out = await page.evaluate(() => {
    const scrolls = (el) =>
      el && (/auto|scroll/.test(getComputedStyle(el).overflowX) || scrolls(el.parentElement));
    return [...document.querySelectorAll('main *')]
      .filter(
        (el) =>
          !el.children.length && el.textContent.trim() && !el.closest('svg, .visually-hidden'),
      )
      .filter((el) => {
        const { left, right, width } = el.getBoundingClientRect();
        return width > 0 && (left < -1 || right > innerWidth + 1) && !scrolls(el);
      })
      .map((el) => el.textContent.trim());
  });
  assert.deepEqual(out, [], `${where}: cut by the edge`);
}

export async function run({ url, open, step }) {
  const check = async (width, look, locale) => {
    const tag = `${width}px ${look} ${locale}`;
    // Contrast is measured on the final colours, not halfway through a fade.
    const { context, page } = await open(
      { viewport: { width, height: 800 }, locale, reducedMotion: 'reduce' },
      tag,
    );
    await page.addInitScript((l) => {
      localStorage.setItem('fantazy-statistics:look', JSON.stringify(l));
    }, look);
    const found = [];
    for (const screen of SCREENS) {
      await page.goto(url + screen);
      await page.locator('main h1').first().waitFor();
      await headerFits(page, `${tag} ${screen}`);
      await wordsFit(page, `${tag} ${screen}`);
      await noOverflow(page, `${tag} ${screen}`);
      // Run by the test tool, not by the page: the page's policy allows no such script.
      await page.evaluate(`${AXE};0`);
      const wrong = await page.evaluate(async () => {
        const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
        return violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        );
      });
      found.push(...wrong.map((what) => `${screen || 'home'} ${what}`));
    }
    await context.close();
    assert.deepEqual(found, [], `${tag}: accessibility`);
  };
  // Whoever is signed in has their medal in the header, and on a wide screen their name too.
  const signedIn = async (locale) => {
    const { context, page } = await open({ locale }, `signed in ${locale}`);
    await context.addInitScript(() => {
      localStorage.setItem('fantazy-statistics:account', JSON.stringify('a'.repeat(43)));
      localStorage.setItem('fantazy-statistics:role', '"player:8"');
    });
    await page.goto(url);
    await page.getByRole('button', { name: /^(רותם|Rotem)/ }).waitFor();
    for (const width of [320, 360, 381, 390, 481, 761, 1001]) {
      await page.setViewportSize({ width, height: 700 });
      await headerFits(page, `signed in ${width}px ${locale}`);
    }
    await context.close();
  };
  await Promise.all([
    signedIn('he-IL'),
    signedIn('en-US'),
    check(1280, 'light', 'he-IL'),
    check(1280, 'dark', 'en-US'),
    check(390, 'dark', 'he-IL'),
    check(390, 'light', 'en-US'),
    check(360, 'light', 'he-IL'),
    check(320, 'dark', 'en-US'),
    check(320, 'light', 'he-IL'),
  ]);
  step(
    'every screen fits and is accessible: desktop, phone and the smallest phones, by day and in the dark, both languages',
  );
}
