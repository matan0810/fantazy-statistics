import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseSiteOverview } from '../../shared/site';
import { cleanUp } from '../src/cleanup';
import entry from '../src/index';
import { call, env } from './client';
import { admin, as, codeOf, count, send, signIn, visit } from './google';

const DAY = 24 * 60 * 60 * 1000;
const HELLO = { he: 'העונה החדשה מתחילה ביום שלישי', en: 'The new season starts on Tuesday' };

const seen = async () => (await call('/site')).json();
const overview = async (token: string) =>
  parseSiteOverview(await (await as(token, '/admin/site')).json());
const log = async (token: string) => {
  const { changes } = await (await as(token, '/admin/overview')).json();
  return changes.map((c: { site: string | null }) => c.site);
};

afterEach(() => {
  delete env.VERSION;
  delete env.DEPLOYED_AT;
  env.ADMIN_USERS = undefined;
});

describe('the message to everyone', () => {
  it('is there for anyone, until its time or until it is taken down', async () => {
    const token = await admin();
    expect(await seen()).toEqual({ message: null });
    const answer = await send('/admin/message', { ...HELLO, days: 3 }, token);
    const { message } = parseSiteOverview(await answer.json());
    expect(Math.abs((message?.until ?? 0) - Date.now() - 3 * DAY)).toBeLessThan(5000);
    expect(await seen()).toEqual({ message: HELLO });

    vi.useFakeTimers({ now: Date.now() + 3 * DAY + 5000, toFake: ['Date'] });
    expect(await seen()).toEqual({ message: null });
    vi.useRealTimers();
    await cleanUp(env, Date.now() + DAY);
    expect(count('site_state')).toBe(1);
    await cleanUp(env, Date.now() + 4 * DAY);
    expect(count('site_state')).toBe(0);

    await send('/admin/message', { he: 'שלום', en: null, days: 1 }, token);
    expect(await seen()).toEqual({ message: { he: 'שלום', en: null } });
    await as(token, '/admin/message', 'DELETE');
    await as(token, '/admin/message', 'DELETE');
    expect(await seen()).toEqual({ message: null });
    expect(await log(token)).toEqual(['message-down', 'message', 'message']);
  });

  it.each<[string, unknown]>([
    ['nothing', { ...HELLO, he: '', days: 1 }],
    ['spaces around it', { ...HELLO, he: ' x', days: 1 }],
    ['too long a line', { ...HELLO, en: 'x'.repeat(121), days: 1 }],
    ['a mark that turns text around', { ...HELLO, he: 'abc\u202edef', days: 1 }],
    ['a time not of the list', { ...HELLO, days: 365 }],
    ['an unknown field', { ...HELLO, days: 1, url: 'https://evil.test' }],
  ])('is refused with %s', async (_, body) => {
    expect((await send('/admin/message', body, await admin())).status).toBe(400);
    expect(count('site_state') + count('changes')).toBe(0);
  });

  it('is not a change to a season, so there is nothing to undo', async () => {
    const token = await admin();
    await send('/admin/message', { ...HELLO, days: 1 }, token);
    const { changes } = await (await as(token, '/admin/overview')).json();
    expect(changes[0]).toMatchObject({ by: await codeOf('the owner'), season: 0, site: 'message' });
    expect((await send('/admin/undo', { change: changes[0].id }, token)).status).toBe(400);
  });
});

describe('stopping sign-in', () => {
  it('keeps out who is out, but never an admin, and leaves in who is in', async () => {
    const token = await admin();
    const player = await signIn('a player');
    const accounts = count('users');
    expect((await send('/admin/pause', { paused: 'yes' }, token)).status).toBe(400);
    await send('/admin/pause', { paused: true }, token);
    await send('/admin/pause', { paused: true }, token);
    expect((await overview(token)).paused).toBe(true);
    expect((await visit({ sub: 'another' })).end).toBe('paused');
    expect(count('users'), 'no account was made').toBe(accounts);
    expect((await as(player, '/me')).status).toBe(200);
    expect(await signIn('the owner')).toBeTruthy();
    await send('/admin/pause', { paused: false }, token);
    expect(await signIn('another')).toBeTruthy();
    expect(await log(token)).toEqual(['resume', 'stop']);
  });
});

describe('the numbers and the health', () => {
  it('are totals, and what runs', async () => {
    const token = await admin();
    await signIn('a player');
    expect(await overview(token)).toEqual({
      message: null,
      paused: false,
      accounts: 2,
      connected: 0,
      bytes: null,
      version: null,
      deployedAt: null,
      errors: [],
      deviceErrors: [],
      uses: { visit: { week: 0, month: 0 }, account: { week: 0, month: 0 } },
    });
    env.VERSION = '3.16.0';
    env.DEPLOYED_AT = '1800000000000';
    expect(await overview(token)).toMatchObject({
      version: '3.16.0',
      deployedAt: 1_800_000_000_000,
    });
  });

  it('count the failures of the server by their shape alone, and forget old ones', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const token = await admin();
    env.DB.raw.exec('ALTER TABLE pictures RENAME TO gone');
    const path = `/proof/${'a'.repeat(32)}.jpg`;
    const ask = () => call(path, { headers: { 'CF-Connecting-IP': '10.0.0.7' } });
    expect((await ask()).status).toBe(500);
    await ask();
    await expect(entry.scheduled(null, env)).rejects.toThrow();
    // What a visitor got wrong is no failure of the server's.
    await call('/nowhere');
    const { errors } = await overview(token);
    expect(errors.map(({ path, count }) => [path, count]).sort()).toEqual([
      ['GET /proof/*', 2],
      ['schedule', 1],
    ]);
    expect(JSON.stringify(env.DB.raw.prepare('SELECT * FROM server_errors').all())).not.toMatch(
      /aaaa|10\.0|gone|pictures/,
    );
    env.DB.raw.exec('ALTER TABLE gone RENAME TO pictures');
    await cleanUp(env, Date.now() + 89 * DAY);
    expect(count('server_errors')).toBe(2);
    await cleanUp(env, Date.now() + 91 * DAY);
    expect(count('server_errors')).toBe(0);
  });
});
