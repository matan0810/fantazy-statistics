/**
 * Brings the server's league into src/data/, so the copy built into the site is the latest:
 *
 *   node scripts/pull-league.ts
 *
 * Run before a release (CLAUDE.md, section 7). It writes only a league that passed every
 * check, so ordered that the change reads well before it is committed.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { parseLeagueDoc } from '../shared/leagueDoc.ts';
import { serverOrigin } from '../shared/origin.ts';

const { api } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const server = serverOrigin(process.env.API_URL ?? api);
if (!server) throw new Error('No server address');

const response = await fetch(`${server}/league`, { signal: AbortSignal.timeout(15_000) });
if (!response.ok) throw new Error(`${server} answered ${response.status}`);
const { revision, league } = parseLeagueDoc(await response.json());

const data = (name: string) => new URL(`../src/data/${name}.json`, import.meta.url);
const known: unknown = JSON.parse(readFileSync(data('revision'), 'utf8')).revision;
if (typeof known !== 'number' || revision < known)
  throw new Error(`The server is at revision ${revision}, behind the site's ${String(known)}`);

const files: Record<string, unknown> = {
  players: league.players,
  // `pointsLost` is written only when true, as in the files.
  seasons: league.seasons.map(({ pointsLost, ...s }) => (pointsLost ? { ...s, pointsLost } : s)),
  results: league.results,
  proofs: Object.fromEntries(league.proofs),
  revision: { revision },
};
const style = JSON.parse(readFileSync(new URL('../.prettierrc.json', import.meta.url), 'utf8'));
for (const [name, value] of Object.entries(files)) {
  const lines = Array.isArray(value)
    ? `[${value.map((record) => JSON.stringify(record)).join(',\n')}]`
    : JSON.stringify(value);
  writeFileSync(data(name), await format(lines, { ...style, parser: 'json' }));
}
console.log(`src/data/ is at revision ${revision}: ${league.seasons.length} seasons.`);
