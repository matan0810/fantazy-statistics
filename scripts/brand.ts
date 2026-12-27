/**
 * Writes the brand's files under public/: the app icons, the favicon, the web manifest and
 * the link card chats show for the site's address. They are committed; run it again after a
 * change to the name, the description, the mark, the colours or the opening picture (a unit test
 * says when):
 *
 *   node scripts/brand.ts        (needs the Chromium that Playwright uses)
 *
 * scripts/brand.lock.json records what each picture was drawn from and what came out.
 */
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { fingerprint, pictures, textFiles } from './brandDrawings.ts';

const file = (path: string) => new URL(`../public/${path}`, import.meta.url);

for (const [path, content] of Object.entries(textFiles())) await writeFile(file(path), content);

const lock: Record<string, { source: string; file: string }> = {};
const browser = await chromium.launch();
for (const { path, width, height, html } of pictures()) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const drawn = await page.screenshot(
    path.endsWith('.jpg') ? { type: 'jpeg', quality: 88 } : { type: 'png' },
  );
  await writeFile(file(path), drawn);
  lock[path] = { source: fingerprint(html), file: fingerprint(drawn) };
  await page.close();
}
await browser.close();
await writeFile(new URL('brand.lock.json', import.meta.url), `${JSON.stringify(lock, null, 2)}\n`);
console.log('Wrote', [...Object.keys(textFiles()), ...Object.keys(lock)].join(', '));
