/**
 * The brand's drawings as text, before a browser turns them into pictures: the app icons and
 * the favicon from the logo, the link card from the home page's own picture,
 * fonts and words, and the web manifest. Pure, so a test can tell when a committed file was
 * drawn from something older.
 *
 * The icons show the logo as the header does (rendered by art/logo.py). The favicon, a few
 * pixels wide in a tab, shows a simpler drawing of it and is written as vector.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/i18n/strings.ts';
import { CARD, name, tagline, token } from './brandFacts.ts';

// the pictures and the logo are drawn for the dark gallery
const INK = token('ink', 'dark');
const GOLD = token('gold', 'dark');

/**
 * The logo for a browser tab: the roof, the columns and the trophy as flat shapes, since the
 * render's fine lines run together at 16 pixels.
 */
const tabMark = `<g fill="${GOLD}"><path d="M50 6 L96 30 V37 H4 V30 Z M10 42 H26 V78 H10 Z M74 42 H90 V78 H74 Z M4 83 H96 V94 H4 Z"/>
<path d="M36 43 H64 V51 C64 60 58 65 53.5 66.5 V72 H60 V78 H40 V72 H46.5 V66.5 C42 65 36 60 36 51 Z"/></g>
<path d="M36 46.5 H31.5 C31 54 34 58 39 59 M64 46.5 H68.5 C69 54 66 58 61 59" fill="none" stroke="${GOLD}" stroke-width="3"/>`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="20" fill="${INK}"/>
<g transform="translate(8 8) scale(0.84)">${tabMark}</g></svg>`;

const embed = (file: string, type: string) =>
  `data:${type};base64,${readFileSync(new URL(`../${file}`, import.meta.url)).toString('base64')}`;

const cardHtml = () => `<html dir="rtl"><style>
@font-face{font-family:T;src:url(${embed('src/assets/fonts/DorianCLM-Book.woff2', 'font/woff2')})}
@font-face{font-family:B;src:url(${embed('src/assets/fonts/HillelCLM-Medium.woff2', 'font/woff2')})}
body{margin:0;height:${CARD.height}px;overflow:hidden;background:${INK};color:${token('text', 'dark')}}
img{position:absolute;left:0;top:-26px;width:1210px}
div{position:absolute;right:64px;top:196px;width:500px;text-align:right}
h1{margin:0;font:112px/1 T}
p{text-wrap:balance;margin:52px 0 0;padding-top:24px;border-top:1px solid ${GOLD};font:31px/1.3 B;color:${token('gold-text', 'dark')}}
</style><body><img src="${embed('src/assets/art/hero.webp', 'image/webp')}"><div><h1>${name.he}</h1><p>${tagline.he}</p></div></body></html>`;

const iconHtml = (size: number, share: number) =>
  `<html><body style="margin:0;height:${size}px;display:grid;place-items:center;background:${INK}">
<img src="${embed('art/logo.png', 'image/png')}" width="${Math.round(size * share)}"></body></html>`;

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
  background_color: token('ink', 'light'),
  theme_color: token('ink', 'light'),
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
  'favicon.svg': `${favicon}\n`,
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
    { path: 'icons/icon-192.png', size: 192, share: 0.8 },
    { path: 'icons/icon-512.png', size: 512, share: 0.8 },
    { path: 'icons/apple-touch-icon.png', size: 180, share: 0.76 },
    // Android crops maskable icons to a circle of 80%: the logo keeps to the middle.
    { path: 'icons/maskable-512.png', size: 512, share: 0.58 },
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
