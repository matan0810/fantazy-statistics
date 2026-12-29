// Browser test: drives the built site in a real Chromium, on a desktop and on an emulated phone, in
// Hebrew and English.
//
//   npm run build && npm run e2e              everything
//   npm run e2e -- lines records              these steps alone
//
// It fails on any page error, console error or Content Security Policy violation, on any request
// that leaves the site and its server, which is the real Worker, run here (api.mjs), on sideways
// scroll and on an accessibility violation. A new screen is added to steps/screens.mjs; a new flow
// is a file in steps/.

import { readdir } from 'node:fs/promises';
import { start } from './lib.mjs';

/** Each step has browser contexts of its own, so they run side by side, a few at a time. */
const AT_ONCE = 4;
/** The longest first, so that none of them is left to run alone at the end. */
const LONG = ['screens', 'phone', 'interactive', 'admin', 'players'];

const all = (await readdir(new URL('steps/', import.meta.url))).map((f) => f.replace('.mjs', ''));
const chosen = process.argv.slice(2);
const unknown = chosen.filter((name) => !all.includes(name));
if (unknown.length) throw new Error(`No such step: ${unknown.join(', ')}`);
const queue = chosen.length ? chosen : [...new Set([...LONG, ...all])];

const site = await start();
const step = (name) => console.log(`ok  ${name}`);
const failed = [];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const { run } = await import(`./steps/${name}.mjs`);
      await run({ ...site, step }).catch((error) => failed.push({ name, error }));
    }
  }),
);
await site.close();
for (const { name, error } of failed) console.error(`not ok  ${name}\n`, error);
if (site.problems.length) console.error(site.problems.join('\n'));
if (failed.length || site.problems.length) process.exit(1);
console.log('all good');
