import { expect, it, vi } from 'vitest';
import { parseLeague } from '../../shared/parse';
import { SERVICE } from '../src/app';
import * as entry from '../src/index';
import { call, env, SITE } from './client';

const NOTHING = { players: [], seasons: [], results: [], proofs: {} };

it('says it is well', async () => {
  const answer = await call('/health');
  expect(await answer.json()).toEqual({ ok: true, service: SERVICE });
});

it('gives the league to anyone, in a form the site accepts', async () => {
  const answer = await call('/league', { headers: { Origin: SITE } });
  expect(answer.status).toBe(200);
  expect(answer.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
  expect(answer.headers.get('Cache-Control')).toBe('no-cache');
  const body: unknown = await answer.json();
  if (typeof body !== 'object' || body === null) throw new Error('no body');
  const { players, seasons, results, proofs } = { ...NOTHING, ...body };
  expect(parseLeague({ players, seasons, results, proofs }).seasons.length).toBeGreaterThan(0);
});

it('answers a device that is up to date with no body, until something changes', async () => {
  const tag = (await call('/league')).headers.get('ETag') ?? '';
  const ask = (value: string) => call('/league', { headers: { 'If-None-Match': value } });
  expect((await ask(tag)).status).toBe(304);
  expect((await ask(`"other", W/${tag}`)).status).toBe(304);
  env.DB.raw.exec('UPDATE state SET revision = revision + 1');
  expect((await ask(tag)).status).toBe(200);
});

it('has no answer before the league was brought in, rather than an empty one', async () => {
  env.DB.raw.exec('UPDATE state SET revision = 0');
  expect((await call('/league')).status).toBe(503);
});

it('refuses what it does not know', async () => {
  expect((await call('/')).status).toBe(404);
  expect((await call('/league/1')).status).toBe(404);
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'])
    expect((await call('/league', { method })).status).toBe(405);
});

it('lets no other site read it from a browser', async () => {
  for (const method of ['GET', 'OPTIONS']) {
    const answer = await call('/league', { method, headers: { Origin: 'https://evil.test' } });
    expect(answer.headers.get('Access-Control-Allow-Origin')).toBeNull();
  }
});

it('slows down an address that asks too much', async () => {
  const keys: string[] = [];
  env.READ_LIMITER = {
    limit: async ({ key }) => {
      keys.push(key);
      return { success: false };
    },
  };
  const answer = await call('/league', { headers: { 'CF-Connecting-IP': '10.0.0.7' } });
  expect(answer.status).toBe(429);
  expect(answer.headers.get('Retry-After')).toBe('60');
  expect(keys).toEqual(['10.0.0.7']);
});

it('names nothing when it breaks, and logs no address and no unknown path', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const logs = vi.spyOn(console, 'log');
  env.DB.raw.exec('DROP TABLE results');
  const answer = await call('/league', { headers: { 'CF-Connecting-IP': '10.0.0.7' } });
  expect(answer.status).toBe(500);
  expect(await answer.json()).toEqual({ error: 'Something went wrong' });
  await call('/secret-in-a-path');
  const written = JSON.stringify([...errors.mock.calls, ...logs.mock.calls]);
  expect(written).not.toMatch(/results|10\.0\.0\.7|secret-in-a-path/);
});

it('exports only its handlers: Cloudflare takes any other export for an entry point', () => {
  expect(Object.keys(entry)).toEqual(['default']);
});
