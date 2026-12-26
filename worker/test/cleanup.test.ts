import { expect, it } from 'vitest';
import { accountCode } from '../../shared/account';
import { cleanUp, IDLE_ACCOUNT_MS, LOG_MS, LOG_ROWS } from '../src/cleanup';
import { env } from './client';
import { begin, count, signIn, visit } from './google';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const TABLES = ['sign_ins', 'sign_in_codes', 'counters', 'sessions', 'users'];
const after = async (ms: number) => {
  await cleanUp(env, Date.now() + ms);
  return TABLES.map(count);
};

it('deletes each thing of a sign-in when its time comes, and not before', async () => {
  await signIn();
  await visit();
  await begin();
  const counters = count('counters');
  expect(await after(MINUTE)).toEqual([1, 1, counters, 1, 1]);
  expect(await after(3 * MINUTE)).toEqual([1, 0, counters, 1, 1]);
  expect(await after(11 * MINUTE)).toEqual([0, 0, counters, 1, 1]);
  expect(await after(61 * MINUTE)).toEqual([0, 0, 0, 1, 1]);
  expect(await after(366 * DAY)).toEqual([0, 0, 0, 0, 1]);
  expect(await after(8 * 365 * DAY)).toEqual([0, 0, 0, 0, 1]);
  expect(await after(IDLE_ACCOUNT_MS - MINUTE)).toEqual([0, 0, 0, 0, 1]);
  expect(await after(IDLE_ACCOUNT_MS + MINUTE)).toEqual([0, 0, 0, 0, 0]);
});

const log = (id: number, at: number, after: string | null = null, by: string | null = null) =>
  env.DB.raw
    .prepare('INSERT INTO changes (id, at, season_id, after, by_code) VALUES (?, ?, 1, ?, ?)')
    .run(id, at, after, by);

it('keeps the log for a year and a thousand changes', async () => {
  const now = Date.now();
  log(1, now - LOG_MS - DAY);
  log(2, now);
  await cleanUp(env, now);
  expect(count('changes')).toBe(1);
  log(2 + LOG_ROWS, now);
  await cleanUp(env, now);
  expect(count('changes')).toBe(1);
});

it('names nobody in the log once their account is gone', async () => {
  await signIn();
  const id = String(env.DB.raw.prepare('SELECT id FROM users').get()?.id);
  const code = `${id.slice(0, 4)}-${id.slice(4, 8)}-${id.slice(8, 12)}`;
  const then = Date.now() + IDLE_ACCOUNT_MS + MINUTE;
  log(1, then, null, code);
  await cleanUp(env, then);
  expect(env.DB.raw.prepare('SELECT by_code FROM changes').get()?.by_code).toBeNull();
});

it('never deletes an admin for being away, nor takes their code off the log', async () => {
  await signIn();
  const id = String(env.DB.raw.prepare('SELECT id FROM users').get()?.id);
  const code = accountCode(id);
  env.ADMIN_USERS = `0000-0000-0000, ${code.toUpperCase()}`;
  const then = Date.now() + 2 * IDLE_ACCOUNT_MS;
  log(1, then, null, code);
  await cleanUp(env, then);
  expect(count('users')).toBe(1);
  expect(env.DB.raw.prepare('SELECT by_code FROM changes').get()?.by_code).toBe(code);
  // Once off the list, like anyone.
  env.ADMIN_USERS = '';
  await cleanUp(env, then);
  expect(count('users')).toBe(0);
});

it('deletes a picture nothing holds, after a day', async () => {
  const add = (path: string) =>
    env.DB.raw.prepare('INSERT INTO pictures VALUES (?, ?, ?)').run(path, '/9j/', Date.now());
  ['/proof/shown.jpg', '/proof/logged.jpg', '/proof/left.jpg'].forEach(add);
  env.DB.raw.exec("INSERT INTO proofs VALUES (3, 9, '/proof/shown.jpg')");
  log(1, Date.now(), '{"proofs":["/proof/logged.jpg"]}');
  await cleanUp(env, Date.now() + DAY / 2);
  expect(count('pictures')).toBe(3);
  await cleanUp(env, Date.now() + 2 * DAY);
  expect(count('pictures')).toBe(2);
});

it('keeps the sums of refusals for thirty days', async () => {
  const now = Date.UTC(2026, 11, 26, 12);
  env.DB.raw.exec("INSERT INTO refusals VALUES ('2026-11-25', 1), ('2026-11-26', 1)");
  await cleanUp(env, now);
  expect(env.DB.raw.prepare('SELECT day FROM refusals').all()).toEqual([{ day: '2026-11-26' }]);
});
