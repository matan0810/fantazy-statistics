import { expect, it } from 'vitest';
import { leagueSeed } from '../../scripts/leagueSeed';
import { parseLeague } from '../../shared/parse';
import type { League } from '../../shared/types';
import { COMPETITIONS } from '../../src/domain/competitions';
import { feats } from '../../src/domain/feats';
import { headToHead } from '../../src/domain/headToHead';
import { builtIn } from '../../src/domain/league';
import { career, medalTable } from '../../src/domain/career';
import { rankChart } from '../../src/domain/rankChart';
import { records } from '../../src/domain/records';
import { ALL_COMPETITIONS, champions, standings, summarize } from '../../src/domain/stats';
import { stories } from '../../src/domain/stories';
import { readLeague } from '../src/league';
import { env } from './client';
import { knownLeague } from './knownLeague';

const { league } = knownLeague(builtIn);

/** Everything the site shows of a league, by each competition alone and by all together. */
const everything = (of: League) => ({
  standings: new Map(of.seasons.map((s) => [s.id, [standings(of, s), summarize(of, s)]])),
  careers: of.players.map((p) => career(of, p)),
  rivals: of.players.map((p) => headToHead(of, p.id)),
  proofs: of.proofs,
  charts: COMPETITIONS.map((c) => [champions(of, c.id), rankChart(of, c.id)]),
  records: [ALL_COMPETITIONS, ...COMPETITIONS.map((c) => new Set([c.id]))].map((filter) => [
    records(of, filter),
    feats(of, filter),
    stories(of, filter),
    medalTable(of, filter),
  ]),
});
it('brings every record over, and no statistic changes on the way', async () => {
  const moved = parseLeague(await readLeague(env.DB));
  expect(moved.results).toHaveLength(league.results.length);
  expect(new Set(moved.results.map((r) => JSON.stringify(r)))).toEqual(
    new Set(league.results.map((r) => JSON.stringify(r))),
  );
  expect(everything(moved)).toEqual(everything(league));
});

it('works once: a later deploy never overwrites what was changed on the server', async () => {
  env.DB.raw.exec("UPDATE results SET team = 'Changed' WHERE season_id = 22 AND rank = 1");
  env.DB.raw.exec('UPDATE state SET revision = 2');
  const before = await readLeague(env.DB);
  env.DB.raw.exec(leagueSeed(builtIn));
  expect(await readLeague(env.DB)).toEqual(before);
});

it('writes a name with a quote as text, not as SQL', async () => {
  const names = await readLeague(env.DB);
  expect(JSON.stringify(names.results)).toContain("Red'n'Gold");
});
