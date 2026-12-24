/**
 * The brand's facts, each from its one source: the name and the tagline in brand.json, the
 * colours in the design tokens (src/styles/global.css), the address in package.json. Read by
 * the build, for the page's title and link card, and by scripts/brand.ts, which draws them.
 */
import { readFileSync } from 'node:fs';
import brand from '../brand.json' with { type: 'json' };
import { STRINGS } from '../src/i18n/strings.ts';

export const CARD = { path: 'icons/card.jpg', width: 1200, height: 630 } as const;

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** A colour from the design tokens, such as `ink`: the light look's, or the dark one's. */
export function token(name: string, look: 'light' | 'dark'): string {
  const rule = look === 'light' ? ':root' : ":root\\[data-look='dark'\\]";
  const found = new RegExp(`^${rule} \\{[^}]*--${name}:\\s*(#[0-9a-f]{6});`, 'm').exec(
    read('src/styles/global.css'),
  );
  if (!found?.[1]) throw new Error(`src/styles/global.css: --${name} must be a #rrggbb colour`);
  return found[1];
}

function homepage(): string {
  const pkg: unknown = JSON.parse(read('package.json'));
  const address = typeof pkg === 'object' && pkg !== null && 'homepage' in pkg && pkg.homepage;
  if (typeof address !== 'string' || !/^https:\/\/[^\s"<>]+[^/]$/.test(address))
    throw new Error('package.json: homepage must be an https address with no slash at its end');
  return address;
}

export const { name, tagline } = brand;

interface Tag {
  tag: string;
  attrs?: Record<string, string>;
  children?: string;
  injectTo: 'head';
}

/** What a browser tab, a home screen and a chat (WhatsApp, Telegram) show for the address. */
export function headTags(): Tag[] {
  const address = homepage();
  const named = (key: string, content: string): Tag => ({
    tag: 'meta',
    attrs: { name: key, content },
    injectTo: 'head',
  });
  const property = (key: string, content: string): Tag => ({
    tag: 'meta',
    attrs: { property: key, content },
    injectTo: 'head',
  });
  return [
    { tag: 'title', children: `${name.he} · ${STRINGS.he.league}`, injectTo: 'head' },
    named('description', tagline.he),
    named('theme-color', token('ink', 'light')),
    named('apple-mobile-web-app-title', name.en),
    property('og:type', 'website'),
    property('og:url', `${address}/`),
    property('og:site_name', name.he),
    property('og:locale', 'he_IL'),
    property('og:title', `${name.he} · ${name.en}`),
    property('og:description', tagline.he),
    // chats fetch the picture from outside the site, so its address must be absolute
    property('og:image', `${address}/${CARD.path}`),
    property('og:image:type', 'image/jpeg'),
    property('og:image:width', String(CARD.width)),
    property('og:image:height', String(CARD.height)),
    property('og:image:alt', `${name.he}: ${tagline.he}`),
    named('twitter:card', 'summary_large_image'),
  ];
}
