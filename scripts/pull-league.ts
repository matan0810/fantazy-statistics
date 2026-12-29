/**
 * Brings the server's league into src/data/, so the copy built into the site is the latest:
 *
 *   node scripts/pull-league.ts
 *
 * Run before a release (CLAUDE.md, section 7). It writes only a league that passed every
 * check, so ordered that the change reads well before it is committed.
 */
import { writeFileSync } from 'node:fs';
import { format } from 'prettier';
import { parseLeagueDoc, toRaw } from '../shared/leagueDoc.ts';
import { serverOrigin } from '../shared/origin.ts';
import { fileOf, objectIn, project, readJson } from './project.ts';

const server = serverOrigin(process.env.API_URL ?? project().api);
if (!server) throw new Error('No server address');

const response = await fetch(`${server}/league`, { signal: AbortSignal.timeout(15_000) });
if (!response.ok) throw new Error(`${server} answered ${response.status}`);
const { revision, league } = parseLeagueDoc(await response.json());

const data = (name: string) => `src/data/${name}.json`;
const known = objectIn(readJson(data('revision')), data('revision')).revision;
if (typeof known !== 'number' || revision < known)
  throw new Error(`The server is at revision ${revision}, behind the site's ${String(known)}`);

const files: Record<string, unknown> = {
  ...toRaw(league),
  revision: { revision },
};
const style = objectIn(readJson('.prettierrc.json'), '.prettierrc.json');
for (const [name, value] of Object.entries(files)) {
  const lines = Array.isArray(value)
    ? `[${value.map((record) => JSON.stringify(record)).join(',\n')}]`
    : JSON.stringify(value);
  writeFileSync(fileOf(data(name)), await format(lines, { ...style, parser: 'json' }));
}
console.log(`src/data/ is at revision ${revision}: ${league.seasons.length} seasons.`);
