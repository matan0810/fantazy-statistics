import { describe, expect, it } from 'vitest';
import { DAY_MS } from '../../shared/time';
import { ERROR_BROWSERS_MAX, ERRORS_PER_DAY } from '../../shared/errorReport';
import { PER_MINUTE } from '../../shared/limits';
import { parseSiteOverview } from '../../shared/site';
import { dayOfUse, USES_PER_DAY } from '../../shared/usage';
import { cleanUp } from '../src/cleanup';
import { sumsOfUse } from '../src/devices';
import { call, env } from './client';
import { admin, as, count, signIn } from './google';

const ERROR = {
  message: 'TypeError: x is not a function',
  file: 'index-A1.js',
  at: '1:20',
  screen: 'home',
  version: '3.16.0',
  browser: 'Chrome 140 · Android',
  crash: false,
};
const post = (path: string, body: unknown, from = '10.0.0.1', token = '') =>
  call(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CF-Connecting-IP': from,
      'User-Agent': 'Mozilla/5.0 (the whole of it)',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
const send = (more: object = {}, from?: string) => post('/errors', { ...ERROR, ...more }, from);
const overview = async (token: string) =>
  parseSiteOverview(await (await as(token, '/admin/site')).json());
const everything = () =>
  JSON.stringify(
    ['device_errors', 'uses', 'counters'].map((table) =>
      env.DB.raw.prepare(`SELECT * FROM ${table}`).all(),
    ),
  );

describe('errors on devices', () => {
  it('are one row for the same error, with every browser it was met in', async () => {
    expect((await send()).status).toBe(204);
    await send({ at: '9:9', screen: 'settings' });
    await send({ browser: 'Safari 18 · iOS', crash: true });
    await send({ browser: 'Chrome 14 · Android' });
    const { deviceErrors } = await overview(await admin());
    expect(deviceErrors).toHaveLength(1);
    expect(deviceErrors[0]).toMatchObject({
      at: '1:20',
      screen: 'home',
      crash: true,
      devices: 4,
      browsers: 'Chrome 140 · Android, Safari 18 · iOS, Chrome 14 · Android',
    });
    await send({ version: '3.17.0' });
    await send({ message: 'TypeError: y is not a function' });
    await send({ file: 'Admin-B2.js' });
    expect(count('device_errors')).toBe(4);
  });

  it('keep the browsers short however many there are', async () => {
    for (let i = 0; i < 60; i++) await send({ browser: `Chrome ${100 + i} · Mac` }, `10.0.1.${i}`);
    const [error] = (await overview(await admin())).deviceErrors;
    expect(error?.devices).toBe(60);
    expect(error?.browsers.length).toBeLessThan(ERROR_BROWSERS_MAX + 60);
  });

  it('hold nothing of who sent them, whatever was sent', async () => {
    const token = await signIn('a player');
    await post(
      '/errors',
      { ...ERROR, message: 'Error: "my words" me@example.com אבא' },
      '203.0.113.7',
      token,
    );
    expect(everything()).toContain('Error: …');
    const user = String(env.DB.raw.prepare('SELECT id FROM users').get()?.id);
    for (const mine of ['my words', 'example', 'אבא', '203.0', 'Mozilla', token, user])
      expect(everything()).not.toContain(mine);
  });

  it.each([
    { file: '../x.js' },
    { screen: 'player/4' },
    { browser: 'Mozilla/5.0 (Linux; Android 14; SM-S911B)' },
    { account: 1 },
    { message: 'x'.repeat(3000) },
  ])('are refused with %j', async (bad) => {
    expect([400, 413]).toContain((await send(bad)).status);
    expect(count('device_errors')).toBe(0);
  });

  it('are limited, from an address and from everyone', async () => {
    for (let i = 0; i < PER_MINUTE.ERROR_LIMITER; i++) expect((await send()).status).toBe(204);
    expect((await send()).status).toBe(429);
    env.DB.raw.prepare("UPDATE counters SET count = ? WHERE key = 'errors'").run(ERRORS_PER_DAY);
    expect((await send({}, '10.0.0.9')).status).toBe(429);
  });

  it('go when an admin has dealt with them, and come back when met again', async () => {
    const token = await admin();
    await send();
    const [error] = (await overview(token)).deviceErrors;
    const path = `/admin/errors/${error?.id}`;
    const answer = await as(token, path, 'DELETE');
    expect(parseSiteOverview(await answer.json()).deviceErrors).toEqual([]);
    for (const wrong of [path, '/admin/errors/x', '/admin/errors/'])
      expect((await as(token, wrong, 'DELETE')).status).toBe(404);
    expect(count('changes'), 'its line in the log').toBe(1);
    await send();
    expect((await overview(token)).deviceErrors[0]?.devices).toBe(1);
  });
});

describe('use', () => {
  it('is added to the sums of the day, with nothing of who', async () => {
    const token = await signIn('a player');
    expect((await post('/uses', { uses: ['visit'] }, '203.0.113.7')).status).toBe(204);
    await post('/uses', { uses: ['visit', 'account'] }, '10.0.0.2', token);
    expect(env.DB.raw.prepare('SELECT * FROM uses ORDER BY event').all()).toEqual([
      { day: dayOfUse(Date.now()), event: 'account', devices: 1 },
      { day: dayOfUse(Date.now()), event: 'visit', devices: 2 },
    ]);
    expect(everything()).not.toContain('203.0');
    expect((await overview(await admin())).uses).toEqual({
      visit: { week: 2, month: 2 },
      account: { week: 1, month: 1 },
    });
  });

  it('is summed over seven days and thirty, today in both', async () => {
    const now = Date.UTC(2026, 11, 23, 12);
    const add = (daysAgo: number, devices: number) =>
      env.DB.raw
        .prepare("INSERT INTO uses VALUES (?, 'visit', ?)")
        .run(dayOfUse(now - daysAgo * DAY_MS), devices);
    [1, 10, 100, 1000, 10_000].forEach((n, i) => add([0, 6, 7, 29, 30][i] ?? 0, n));
    expect((await sumsOfUse(env, now)).visit).toEqual({ week: 11, month: 1111 });
  });

  it('refuses anything not of the list, and a flood', async () => {
    for (const bad of [{ uses: ['x'] }, { uses: [] }, { uses: ['visit'], who: 1 }, 'visit'])
      expect((await post('/uses', bad)).status).toBe(400);
    env.DB.raw.prepare('UPDATE counters SET count = ?').run(USES_PER_DAY);
    expect((await post('/uses', { uses: ['visit'] })).status).toBe(429);
  });
});

it('errors go 90 days after they were first met, and sums after 400 days', async () => {
  await send();
  await post('/uses', { uses: ['visit'] });
  const left = async (days: number) => {
    await cleanUp(env, Date.now() + days * DAY_MS);
    return [count('device_errors'), count('uses')];
  };
  expect(await left(89)).toEqual([1, 1]);
  await send();
  expect(await left(91)).toEqual([0, 1]);
  expect(await left(400)).toEqual([0, 1]);
  expect(await left(401)).toEqual([0, 0]);
});

it('deleting an account leaves them, since nothing in them is tied to one', async () => {
  const token = await signIn('a player');
  await post('/errors', ERROR, '10.0.0.1', token);
  await post('/uses', { uses: ['visit', 'account'] }, '10.0.0.1', token);
  await as(token, '/me', 'DELETE');
  expect([count('users'), count('device_errors'), count('uses')]).toEqual([0, 1, 2]);
});
