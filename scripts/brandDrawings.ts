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

// the link card is a picture of the dark gallery; the icons stand on the light one's ivory
const INK = token('ink', 'dark');
const GOLD = token('gold', 'dark');

/** One side of the wreath, from the bottom up: a few broad leaves on a circle. */
const leaves = [0, 1, 2, 3, 4]
  .map((i) => {
    const turn = 32 + i * 28;
    return `<path transform="rotate(${-turn} 50 50) translate(50 95)" d="M-11 0 Q0 -8 11 0 Q0 8 -11 0 Z"/>`;
  })
  .join('');

/**
 * The logo for a browser tab: the trophy and a few leaves as flat shapes, since the render's fine
 * lines run together at 16 pixels.
 */
const tabMark = `<g class="fill">${leaves}<g transform="matrix(-1 0 0 1 100 0)">${leaves}</g>
<path d="M33 24 H67 V38 C67 51 60 58 54 60 V68 H63 V76 H37 V68 H46 V60 C40 58 33 51 33 38 Z"/></g>
<path d="M33 29 H25 C24 40 28 47 37 49 M67 29 H75 C76 40 72 47 63 49" class="line"/>`;

/** No ground of its own, so it sits on any tab: a deep gold on a light one, a bright one on a dark. */
const inGold = (look: 'light' | 'dark') =>
  `.fill{fill:${token('gold-text', look)}}.line{fill:none;stroke:${token('gold-text', look)};stroke-width:4}`;
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<style>${inGold('light')}@media (prefers-color-scheme:dark){${inGold('dark')}}</style>
${tabMark}</svg>`;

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

/** The logo a shade deeper than in the header, or its gold fades among a phone's icons. */
const iconHtml = (size: number, share: number) =>
  `<html><body style="margin:0;height:${size}px;display:grid;place-items:center;background:radial-gradient(circle at 50% 38%,${token('surface', 'light')},#ece3d0)">
<img src="${embed('art/logo.png', 'image/png')}" width="${Math.round(size * share)}" style="filter:brightness(.66) saturate(1.45)"></body></html>`;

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
    { path: 'icons/icon-192.png', size: 192, share: 0.92 },
    { path: 'icons/icon-512.png', size: 512, share: 0.92 },
    { path: 'icons/apple-touch-icon.png', size: 180, share: 0.9 },
    // Android crops maskable icons to a circle of 80%: the logo, itself round, just fits it.
    { path: 'icons/maskable-512.png', size: 512, share: 0.8 },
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
