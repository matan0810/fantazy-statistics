/**
 * Writes the SQL that brings src/data/ into the server's database the first time:
 *
 *   node scripts/seed-league.ts <file.sql>
 *
 * Used by the Deploy Worker workflow. Running it again changes nothing (leagueSeed.ts). The
 * file is made when needed and never committed, so the data is not in the repository twice.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseLeagueDoc } from '../shared/leagueDoc.ts';
import { leagueSeed } from './leagueSeed.ts';

const [target] = process.argv.slice(2);
if (!target) throw new Error('Usage: node scripts/seed-league.ts <file.sql>');

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const { revision } = JSON.parse(
  readFileSync(new URL('../src/data/revision.json', import.meta.url), 'utf8'),
);
const doc = parseLeagueDoc({
  revision,
  players: read('players'),
  seasons: read('seasons'),
  results: read('results'),
  proofs: read('proofs'),
});
writeFileSync(target, leagueSeed(doc));
console.log(`Wrote ${doc.league.seasons.length} seasons and ${doc.league.results.length} results.`);
