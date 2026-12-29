// What the server says: a result entered since shows at once, and without it the last copy does.

import assert from 'node:assert/strict';
import { startApi } from '../api.mjs';
import { API, noBrokenPictures } from '../lib.mjs';

export async function run({ url, open, problems, step }) {
  // It changes the league, so it has a server of its own.
  const api = await startApi(url);
  const { context: live, page: fresh } = await open({ locale: 'he-IL' }, 'server', api);
  await fresh.goto(`${url}#/season/22`);
  const champion = fresh.locator('tbody tr').first();
  await champion.getByText('Shark Tank').waitFor();
  api.sql("UPDATE results SET team = 'Whale Tank' WHERE season_id = 22 AND rank = 1");
  // The site was in the background and comes back: the new result shows with no reload.
  await fresh.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await champion.getByText('Whale Tank').waitFor();
  step('server: a change on the server shows when the reader comes back to the page');

  // A chart that is open makes room for a season that arrives.
  await fresh.goto(`${url}#/lines/ucl`);
  const seasonsAt = fresh.getByRole('img', { name: /ליגת האלופות/ }).locator('text');
  await seasonsAt.filter({ hasText: '25/26' }).waitFor();
  api.sql(
    "INSERT INTO seasons (id, competition, year) VALUES (76, 'ucl', 2027)",
    "INSERT INTO results VALUES (76, 4, 1, 300, 'FC Next', NULL)",
  );
  await fresh.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await seasonsAt.filter({ hasText: '26/27' }).waitFor();
  assert.ok(await fresh.getByRole('button', { name: 'כל העונות' }).isDisabled(), 'not zoomed');
  await fresh.goto(`${url}#/season/22`);
  step('server: a season that arrives has its place in a chart that is open');

  // The address of a season entered after the copy on this device.
  api.sql(
    "INSERT INTO seasons (id, competition, year) VALUES (77, 'euro', 2028)",
    "INSERT INTO results VALUES (77, 4, 1, 300, 'FC Later', NULL)",
  );
  const { context: old, page: late } = await open({ locale: 'he-IL' }, 'server, new season', api);
  await late.goto(`${url}#/season/77`);
  await late.getByRole('heading', { level: 2, name: /2028/ }).waitFor();
  assert.match(late.url(), /#\/season\/77$/);
  await noBrokenPictures(late, 'a season from the server');
  await old.close();
  step('server: the address of a new season opens on a device that has an older copy');

  // The server is down: the last copy this device got, not the one built into the site.
  await live.unroute(`${API}/**`);
  await live.route(`${API}/**`, (route) => route.fulfill({ status: 503, body: '{}' }));
  const reported = problems.length;
  await fresh.reload();
  await champion.getByText('Whale Tank').waitFor();
  // The browser itself reports the failed request; nothing else may go wrong.
  assert.ok(problems.splice(reported).every((p) => /Failed to load resource/.test(p)));
  await live.close();
  api.reset();
  step('server: when it is down, the last copy this device got is shown');
}
