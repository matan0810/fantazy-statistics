/**
 * Writes the link card that chats show for the site's address, from the home page's own
 * picture, fonts and words:
 *
 *   node scripts/card.ts        (needs the Chromium that Playwright uses)
 *
 * A JPEG well under 300 KB: WhatsApp drops heavier previews.
 */
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { STRINGS } from '../src/i18n/strings.ts';

const root = new URL('../', import.meta.url);
const data = async (file: string, type: string) =>
  `data:${type};base64,${(await readFile(new URL(file, root))).toString('base64')}`;
const [hero, title, text] = await Promise.all([
  data('src/assets/art/hero.webp', 'image/webp'),
  data('src/assets/fonts/DorianCLM-Book.woff2', 'font/woff2'),
  data('src/assets/fonts/HillelCLM-Medium.woff2', 'font/woff2'),
]);
const { heroTitle, heroLine } = STRINGS.he;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<html dir="rtl"><style>
@font-face{font-family:T;src:url(${title})}@font-face{font-family:B;src:url(${text})}
body{margin:0;height:630px;overflow:hidden;background:#090909;color:#f0eadf}
img{position:absolute;left:0;top:-26px;width:1210px}
div{position:absolute;right:64px;top:196px;width:500px;text-align:right}
h1{margin:0;font:112px/1 T}p{margin:52px 0 0;padding-top:24px;border-top:1px solid #c8a96a;font:31px/1.3 B;color:#e0c791}
</style><body><img src="${hero}"><div><h1>${heroTitle}</h1><p>${heroLine}</p></div></body></html>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({
  path: new URL('public/icons/card.jpg', root).pathname,
  type: 'jpeg',
  quality: 88,
});
await browser.close();
console.log('Wrote public/icons/card.jpg');
