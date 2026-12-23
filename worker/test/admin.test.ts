import { afterEach, describe, expect, it, vi } from 'vitest';
import { NEW_OPEN_MS, UNLOCK_MS } from '../../shared/lock';
import { parseLeague } from '../../shared/parse';
import { parseSeasonDoc, seasonDoc, type SeasonDoc } from '../../shared/seasonDoc';
import { readLeague } from '../src/league';
import { call, env } from './client';
import { admin, as, codeOf, count, send, signIn } from './google';

const league = async () => parseLeague(await readLeague(env.DB));
const seasonNow = async (id: number) => seasonDoc(await league(), id);
const revision = () => Number(env.DB.raw.prepare('SELECT revision FROM state').get()?.revision);
const season = async (id: number) => {
  const doc = await seasonNow(id);
  if (!doc) throw new Error(`No season ${id}`);
  return doc;
};

/** Opens a season with no line in the log, for the tests that are not about the lock. */
const openNow = (id: number) =>
  env.DB.raw.prepare('UPDATE seasons SET open_until = ? WHERE id = ?').run(Date.now() + 1e6, id);

const NEW: SeasonDoc = {
  competition: 'ucl',
  year: 2027,
  name: 'ליגת הבדיקות',
  pointsLost: false,
  results: [
    { player: 4, rank: 1, points: 900, team: 'FC Test', coach: 'מתן' },
    { player: 2, rank: 2, points: 850, team: "O'Neill; DROP TABLE results", coach: null },
    { player: 1, rank: 3, points: 850, team: null, coach: null },
  ],
  proofs: [],
};
const save = (token: string, doc: unknown, id: number | null = null, at = revision()) =>
  send('/admin/season', { id, revision: at, season: doc }, token);

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString('base64');

describe('admin addresses', () => {
  it.each([
    ['POST', '/admin/season'],
    ['POST', '/admin/undo'],
    ['GET', '/admin/overview'],
    ['POST', '/admin/unlock'],
    ['POST', '/admin/pictures'],
  ])('%s %s refuses anyone but an admin, before reading anything', async (method, path) => {
    const body = method === 'POST' ? '{' : undefined;
    const ask = (token: string) =>
      call(path, { method, body, headers: { Authorization: `Bearer ${token}` } });
    expect((await ask('')).status).toBe(401);
    const token = await signIn();
    expect((await ask(token)).status).toBe(403);
    env.ADMIN_USERS = '';
    expect((await ask(token)).status).toBe(403);
    expect(count('changes') + count('pictures')).toBe(0);
  });

  it('are left out of reach once the account leaves ADMIN_USERS', async () => {
    const token = await admin();
    expect((await as(token, '/admin/overview')).status).toBe(200);
    env.ADMIN_USERS = undefined;
    expect((await as(token, '/admin/overview')).status).toBe(403);
  });
});

describe('a season', () => {
  it('is added with the next id, for everyone at once, and logged', async () => {
    const token = await admin();
    const from = revision();
    const tag = (await call('/league')).headers.get('ETag') ?? '';
    const answer = await save(token, NEW);
    expect(await answer.json()).toEqual({ season: 24, revision: from + 1 });
    expect(await seasonNow(24)).toEqual(parseSeasonDoc(NEW));
    expect((await call('/league', { headers: { 'If-None-Match': tag } })).status).toBe(200);
    const { changes } = await (await as(token, '/admin/overview')).json();
    expect(changes).toEqual([
      expect.objectContaining({
        by: await codeOf('the owner'),
        season: 24,
        before: null,
        undoes: null,
      }),
    ]);
  });

  it('is corrected in place, and every other season stays as it was', async () => {
    const token = await admin();
    openNow(22);
    const before = await league();
    const doc = await season(22);
    const next = { ...doc, results: doc.results.map((r) => ({ ...r, team: 'חדש' })) };
    expect((await save(token, next, 22)).status).toBe(200);
    const after = await league();
    expect(seasonDoc(after, 22)).toEqual(next);
    const others = (of: typeof before) => of.results.filter((r) => r.season !== 22);
    expect(others(after)).toEqual(others(before));
    expect(after.seasons).toEqual(before.seasons);
  });

  it('that did not change makes no revision and no line in the log', async () => {
    const token = await admin();
    openNow(22);
    const at = revision();
    expect(await (await save(token, await season(22), 22)).json()).toEqual({
      season: 22,
      revision: at,
    });
    expect([revision(), count('changes')]).toEqual([at, 0]);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['an unknown field', { ...NEW, admin: true }],
    ['an unknown field of a result', { ...NEW, results: [{ ...NEW.results[0], id: 1 }] }],
    ['an unknown competition', { ...NEW, competition: 'nba' }],
    ['a year out of range', { ...NEW, year: 1999 }],
    ['a season that exists', { ...NEW, year: 2026 }],
    ['no results', { ...NEW, results: [] }],
    ['an unknown player', { ...NEW, results: [{ ...NEW.results[0], player: 99 }] }],
    ['a player twice', { ...NEW, results: [NEW.results[0], { ...NEW.results[1], player: 4 }] }],
    ['a place twice', { ...NEW, results: [NEW.results[0], { ...NEW.results[1], rank: 1 }] }],
    [
      'points out of order',
      { ...NEW, results: [{ ...NEW.results[0], points: 1 }, NEW.results[1]] },
    ],
    ['points missing', { ...NEW, results: [{ ...NEW.results[0], points: null }] }],
    ['a long name', { ...NEW, name: 'x'.repeat(61) }],
    ['a mark that turns text around', { ...NEW, name: 'abc\u202edef' }],
    ['a picture of nobody', { ...NEW, proofs: [`/proof/${'a'.repeat(32)}.jpg`] }],
    ['a picture elsewhere', { ...NEW, proofs: ['https://evil.test/x.png'] }],
    ["another season's file", { ...NEW, proofs: ['/proofs/champions/x.png'] }],
  ])('is refused with %s, and nothing is written', async (_, doc) => {
    const token = await admin();
    const at = revision();
    const answer = await save(token, doc);
    expect(answer.status).toBe(400);
    expect(JSON.stringify(await answer.json())).not.toMatch(/evil|FC Test|SQLITE/);
    expect([revision(), count('seasons'), count('changes')]).toEqual([at, 23, 0]);
  });

  it('is refused over a league that changed since, also at the very same moment', async () => {
    const token = await admin();
    const at = revision();
    expect((await save(token, NEW, null, at - 1)).status).toBe(409);
    const both = await Promise.all([
      save(token, NEW, null, at),
      save(token, { ...NEW, year: 2028 }, null, at),
    ]);
    expect(both.map((a) => a.status).sort()).toEqual([200, 409]);
    expect([revision(), count('seasons'), count('changes')]).toEqual([at + 1, 24, 1]);
  });

  it('is refused by an id that is not there, a body too large, or one that is not JSON', async () => {
    const token = await admin();
    expect((await save(token, NEW, 99)).status).toBe(400);
    expect((await save(token, { ...NEW, name: 'x'.repeat(40_000) })).status).toBe(413);
    const post = (type: string, body: string) =>
      call('/admin/season', {
        method: 'POST',
        body,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': type },
      });
    expect((await post('application/json', '{')).status).toBe(400);
    expect((await post('text/plain', '{}')).status).toBe(415);
    expect((await post('application/json', '{"season":1,"extra":2}')).status).toBe(400);
  });

  it('every season there is can be sent back as it is', async () => {
    const all = await league();
    for (const { id } of all.seasons) {
      const doc = seasonDoc(all, id);
      expect(parseSeasonDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    }
  });
});

describe('undo', () => {
  const undo = (token: string, change: unknown) => send('/admin/undo', { change }, token);

  it('brings a season back exactly, and can itself be undone', async () => {
    const token = await admin();
    openNow(22);
    const before = await season(22);
    const next = { ...before, name: 'אחר', results: before.results.slice(0, 3) };
    await save(token, next, 22);
    expect((await undo(token, 1)).status).toBe(200);
    expect(await seasonNow(22)).toEqual(before);
    expect((await undo(token, 2)).status).toBe(200);
    expect(await seasonNow(22)).toEqual(next);
    const { changes } = await (await as(token, '/admin/overview')).json();
    expect(changes.map((c: { undoes: unknown }) => c.undoes)).toEqual([2, 1, null]);
  });

  it('takes out a season that was added, whose id is not given again', async () => {
    const token = await admin();
    await save(token, NEW);
    expect((await undo(token, 1)).status).toBe(200);
    expect(await seasonNow(24)).toBeNull();
    expect(await (await save(token, NEW)).json()).toMatchObject({ season: 25 });
  });

  it('is refused once the season changed again, or for a change that is not there', async () => {
    const token = await admin();
    openNow(22);
    const doc = await season(22);
    await save(token, { ...doc, name: 'א' }, 22);
    await save(token, { ...doc, name: 'ב' }, 22);
    expect((await undo(token, 1)).status).toBe(409);
    expect((await undo(token, 9)).status).toBe(404);
    for (const wrong of ['1', null, 1.5]) expect((await undo(token, wrong)).status).toBe(400);
  });

  it('is refused when the season would no longer fit', async () => {
    const token = await admin();
    openNow(23);
    const doc = await season(23);
    await save(token, { ...doc, year: 2030 }, 23);
    await save(token, { ...NEW, competition: 'world-cup', year: 2026 });
    expect((await undo(token, 1)).status).toBe(400);
  });
});

describe('the lock', () => {
  afterEach(() => vi.useRealTimers());
  const later = (ms: number) => vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + ms });
  const unlock = (token: string, id: unknown, reason: unknown = 'טעות בנקודות של נתי') =>
    send('/admin/unlock', { season: id, reason }, token);
  const overview = async (token: string) => (await as(token, '/admin/overview')).json();
  const renamed = async (id: number, name: string) => ({ ...(await season(id)), name });

  it('is on every season the league came with', async () => {
    const token = await admin();
    expect((await overview(token)).open).toEqual([]);
    const at = revision();
    for (const { id } of (await league()).seasons)
      expect((await save(token, await renamed(id, 'אחר'), id)).status).toBe(423);
    expect([revision(), count('changes')]).toEqual([at, 0]);
  });

  it('opens one season for an hour, for a reason the log keeps', async () => {
    const token = await admin();
    const at = revision();
    const { open } = await (await unlock(token, 22)).json();
    expect(open).toEqual([{ season: 22, until: expect.any(Number) }]);
    expect(revision()).toBe(at);
    expect((await save(token, await renamed(22, 'א'), 22)).status).toBe(200);
    expect((await save(token, await renamed(21, 'א'), 21)).status).toBe(423);
    const { changes } = await overview(token);
    expect(changes[1]).toMatchObject({ season: 22, reason: 'טעות בנקודות של נתי' });
    expect(changes[1].before).toEqual(changes[1].after);
    expect(changes[0].reason).toBeNull();
    later(UNLOCK_MS + 1000);
    expect((await save(token, await renamed(22, 'ב'), 22)).status).toBe(423);
    expect((await send('/admin/undo', { change: 2 }, token)).status).toBe(423);
    expect((await overview(token)).open).toEqual([]);
  });

  it('leaves a new season open for two weeks, however often it is corrected', async () => {
    const token = await admin();
    await save(token, NEW);
    later(NEW_OPEN_MS - 60_000);
    expect((await save(token, { ...NEW, name: 'תיקון' }, 24)).status).toBe(200);
    // Correcting it does not begin its time again.
    later(61_000);
    expect((await save(token, { ...NEW, name: 'עוד' }, 24)).status).toBe(423);
  });

  it('does not lock an open season sooner when it is opened again', async () => {
    const token = await admin();
    await save(token, NEW);
    const [before] = (await overview(token)).open;
    expect((await (await unlock(token, 24)).json()).open).toEqual([before]);
  });

  it.each<[string, unknown, unknown]>([
    ['no reason', 22, ''],
    ['spaces for a reason', 22, '     '],
    ['a reason that is not text', 22, { a: 1 }],
    ['an endless reason', 22, 'x'.repeat(121)],
    ['a season that is not there', 99, 'סיבה טובה'],
    ['a season by its text', '22', 'סיבה טובה'],
  ])('stays shut with %s', async (_, id, reason) => {
    const token = await admin();
    expect((await unlock(token, id, reason)).status).toBe(400);
    expect((await overview(token)).open).toEqual([]);
    expect(count('changes')).toBe(0);
  });

  it('has nothing to undo in an opening', async () => {
    const token = await admin();
    await unlock(token, 22);
    expect((await send('/admin/undo', { change: 1 }, token)).status).toBe(400);
  });
});

describe('screenshots', () => {
  it('are kept, shown to anyone and held by a season', async () => {
    const token = await admin();
    const { path } = await (await send('/admin/pictures', { jpeg: JPEG }, token)).json();
    expect((await save(token, { ...NEW, proofs: [path] })).status).toBe(200);
    expect((await league()).proofs.get(24)).toEqual([path]);
    const shown = await call(path);
    expect(Buffer.from(await shown.arrayBuffer()).toString('base64')).toBe(JPEG);
    expect(shown.headers.get('Content-Type')).toBe('image/jpeg');
    expect(shown.headers.get('Content-Disposition')).toMatch(/^attachment/);
    expect(shown.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('are JPEG alone, and not too large', async () => {
    const token = await admin();
    const add = (jpeg: unknown) => send('/admin/pictures', { jpeg }, token);
    const html = Buffer.from('<script>alert(1)</script>').toString('base64');
    for (const wrong of [undefined, 7, '', html, `${JPEG}<`, `data:image/jpeg;base64,${JPEG}`])
      expect((await add(wrong)).status).toBe(400);
    expect((await add(`/9j/${'A'.repeat(700_000)}`)).status).toBe(413);
    expect(count('pictures')).toBe(0);
  });

  it('are found only by their whole address', async () => {
    for (const path of ['/proof/', '/proof/x.jpg', `/proof/${'a'.repeat(32)}.jpg`, '/proof/%25'])
      expect((await call(path)).status).toBe(404);
  });
});

it('leaves what a deleted admin changed, with nobody named', async () => {
  const token = await admin();
  await save(token, NEW);
  await as(token, '/me', 'DELETE');
  expect(env.DB.raw.prepare('SELECT by_code FROM changes').get()?.by_code).toBeNull();
  expect(await seasonNow(24)).not.toBeNull();
});

it('slows an admin down after sixty calls in a minute', async () => {
  const token = await admin();
  for (let i = 0; i < 60; i++) await as(token, '/admin/overview');
  expect((await as(token, '/admin/overview')).status).toBe(429);
});
