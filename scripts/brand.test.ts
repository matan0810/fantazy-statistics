import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fingerprint, pictures, textFiles } from './brandDrawings';
import { CARD, headTags, name, description } from './brandFacts';
import lock from './brand.lock.json';

const publicFile = (path: string) => new URL(`../public/${path}`, import.meta.url);
const redraw = 'is out of date: run node scripts/brand.ts';

describe('the brand files', () => {
  it.each(Object.entries(textFiles()))('%s is written from the current facts', (path, content) => {
    expect(readFileSync(publicFile(path), 'utf8'), `public/${path} ${redraw}`).toBe(content);
  });

  it.each(pictures())('$path is drawn from the current facts', ({ path, html }) => {
    expect(new Map(Object.entries(lock)).get(path), `public/${path} ${redraw}`).toEqual({
      source: fingerprint(html),
      file: fingerprint(readFileSync(publicFile(path))),
    });
  });

  it('keeps the link card light enough for WhatsApp, which drops heavier previews', () => {
    expect(statSync(publicFile(CARD.path)).size).toBeLessThan(300_000);
  });
});

describe('the page head', () => {
  const content = (key: string) =>
    headTags().find((t) => t.attrs?.property === key || t.attrs?.name === key)?.attrs?.content;

  it('names the site and its card, with the card at an absolute address', () => {
    expect(content('og:title')).toContain(name.he);
    expect(content('og:description')).toBe(description);
    expect(content('description')).toBe(description);
    expect(content('og:image')).toBe(`${content('og:url')}${CARD.path}`);
    expect(content('og:image')).toMatch(/^https:\/\//);
    expect(content('twitter:card')).toBe('summary_large_image');
  });
});
