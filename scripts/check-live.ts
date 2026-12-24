/**
 * After a deploy: the site's address serves the build in dist/ with its headers, and the server
 * lets that address read the league. Waits up to four minutes, since both take a while to spread.
 *
 *   node scripts/check-live.ts
 */
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { homepage, api }: { homepage: string; api: string } = JSON.parse(read('package.json'));
const built = read('dist/index.html');

/** What is not right yet, or undefined when all is. */
async function trouble(): Promise<string | undefined> {
  const page = await fetch(`${homepage}/`, { cache: 'no-store' });
  if ((await page.text()) !== built)
    return `${homepage} does not serve this build (${page.status})`;
  if (!page.headers.get('content-security-policy')?.includes('frame-ancestors'))
    return `${homepage} does not send its headers`;
  const league = await fetch(`${api}/league`, { headers: { Origin: homepage } });
  if (league.headers.get('access-control-allow-origin') !== homepage)
    return `${api} does not answer ${homepage}`;
  return undefined;
}

const until = Date.now() + 4 * 60_000;
for (;;) {
  const wrong = await trouble().catch((error: unknown) => String(error));
  if (!wrong) break;
  console.log(wrong);
  if (Date.now() > until) throw new Error(wrong);
  await new Promise((done) => setTimeout(done, 5000));
}
console.log(`${homepage} is live.`);
