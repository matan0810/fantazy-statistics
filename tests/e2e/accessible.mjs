// Every screen, by day and in the dark, on a desktop and a phone, passes axe-core's rules:
// contrast, names, roles, headings, landmarks.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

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
];

export async function accessible({ url, open, step }) {
  const check = async (width, look, locale) => {
    const tag = `${width}px ${look} ${locale}`;
    // Contrast is measured on the final colours, not halfway through a fade.
    const { context, page } = await open(
      { viewport: { width, height: 800 }, locale, reducedMotion: 'reduce' },
      tag,
    );
    await page.addInitScript((l) => {
      localStorage.setItem('hall-of-fame:look', JSON.stringify(l));
    }, look);
    const found = [];
    for (const screen of SCREENS) {
      await page.goto(url + screen);
      await page.locator('main h1').first().waitFor();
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
  await Promise.all([
    check(1280, 'light', 'he-IL'),
    check(1280, 'dark', 'en-US'),
    check(390, 'dark', 'he-IL'),
    check(390, 'light', 'en-US'),
  ]);
  step('every screen is accessible: desktop and phone, by day and in the dark, both languages');
}
