/**
 * The brand's drawings as text, before a browser turns them into pictures: the app icons and
 * the favicon from the mark in src/ui/mark.ts, the link card from the home page's own picture,
 * fonts and words, and the web manifest. Pure, so a test can tell when a committed file was
 * drawn from something older.
 *
 * The icons show the emblem (the trophy in its laurel wreath), as the header does. The
 * favicon, a few pixels wide in a tab, shows the trophy alone and is written as vector.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/i18n/strings.ts';
import { EMBLEM_TROPHY, LEAF_PATH, TROPHY, WREATH, WREATH_TIE } from '../src/ui/mark.ts';
import { CARD, name, tagline, token } from './brandFacts.ts';

const INK = token('ink');
const GOLD = token('gold');

const trophy = `<path d="${TROPHY.body}" fill="${GOLD}"/>
<path d="${TROPHY.handles}" fill="none" stroke="${GOLD}" stroke-width="3.4" stroke-linecap="round"/>
<path d="${TROPHY.sheen}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>`;

const wreath = WREATH.map(
  (b) =>
    `<path d="${b.stem}" fill="none" stroke="${GOLD}" stroke-width="1.3"/>` +
    b.leaves
      .map(
        (l) =>
          `<path d="${LEAF_PATH}" fill="${GOLD}" transform="translate(${l.x.toFixed(2)} ${l.y.toFixed(2)}) rotate(${l.rotate.toFixed(1)}) scale(${l.scale.toFixed(3)})"/>`,
      )
      .join(''),
).join('');

/** As src/ui/Emblem.tsx draws it. */
const emblem = `${wreath}<path d="${WREATH_TIE}" fill="none" stroke="${GOLD}" stroke-width="1.4"/>
<g transform="${EMBLEM_TROPHY}">${trophy}</g>`;

/** A drawing in its 100-unit box, filling `share` of a square on the site's black. */
function icon(drawing: string, share: number, rounded: boolean, nudge = 0): string {
  const offset = (100 - 100 * share) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" ${rounded ? 'rx="22"' : ''} fill="${INK}"/>
<g transform="translate(${offset} ${offset + nudge * share}) scale(${share})">${drawing}</g></svg>`;
}

const embed = (file: string, type: string) =>
  `data:${type};base64,${readFileSync(new URL(`../src/assets/${file}`, import.meta.url)).toString('base64')}`;

const cardHtml = () => `<html dir="rtl"><style>
@font-face{font-family:T;src:url(${embed('fonts/DorianCLM-Book.woff2', 'font/woff2')})}
@font-face{font-family:B;src:url(${embed('fonts/HillelCLM-Medium.woff2', 'font/woff2')})}
body{margin:0;height:${CARD.height}px;overflow:hidden;background:${INK};color:${token('text')}}
img{position:absolute;left:0;top:-26px;width:1210px}
div{position:absolute;right:64px;top:196px;width:500px;text-align:right}
h1{margin:0;font:112px/1 T}
p{margin:52px 0 0;padding-top:24px;border-top:1px solid ${GOLD};font:31px/1.3 B;color:${token('gold-text')}}
</style><body><img src="${embed('art/hero.webp', 'image/webp')}"><div><h1>${name.he}</h1><p>${tagline.he}</p></div></body></html>`;

const iconHtml = (size: number, share: number) => {
  const svg = icon(emblem, share, false).replace('<svg ', `<svg width="${size}" height="${size}" `);
  return `<html><body style="margin:0;background:${INK}">${svg}</body></html>`;
};

const manifest = () => ({
  name: name.en,
  short_name: name.en,
  description: tagline.he,
  lang: 'he',
  dir: 'rtl',
  id: './',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: INK,
  theme_color: INK,
  categories: ['sports', 'entertainment'],
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  shortcuts: [{ name: STRINGS.he.nav.records, url: './#/records' }],
});

/** Every file under public/ that is written as it is. */
export const textFiles = (): Record<string, string> => ({
  'favicon.svg': `${icon(trophy, 0.9, true, -1)}\n`,
  'manifest.webmanifest': `${JSON.stringify(manifest(), null, 2)}\n`,
});

interface Picture {
  path: string;
  width: number;
  height: number;
  html: string;
}

/** Every file under public/ that a browser draws. */
export const pictures = (): Picture[] => [
  ...[
    { path: 'icons/icon-192.png', size: 192, share: 0.86 },
    { path: 'icons/icon-512.png', size: 512, share: 0.86 },
    { path: 'icons/apple-touch-icon.png', size: 180, share: 0.82 },
    // Android crops maskable icons to a circle of 80%: the emblem keeps to the middle.
    { path: 'icons/maskable-512.png', size: 512, share: 0.66 },
  ].map(({ path, size, share }) => ({
    path,
    width: size,
    height: size,
    html: iconHtml(size, share),
  })),
  { ...CARD, html: cardHtml() },
];

export const fingerprint = (content: string | Buffer) =>
  createHash('sha256').update(content).digest('hex').slice(0, 16);
