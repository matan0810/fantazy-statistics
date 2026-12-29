import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOKEN } from '../../shared/account';
import { challenge } from '../src/auth';
import { call, env, SITE } from './client';
import { deployedLimiters } from './local';
import {
  admin,
  as,
  begin,
  codeOf,
  count,
  endOf,
  locationOf,
  SECRET,
  send,
  signIn,
  trade,
  visit,
} from './google';

afterEach(() => vi.useRealTimers());
const later = (ms: number) => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + ms });
};
const MINUTE = 60_000;

describe('signing in', () => {
  it('goes to Google with PKCE, asking for no name and no email', async () => {
    const { to, token } = await visit();
    expect(to.origin + to.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    const asked = Object.fromEntries(to.searchParams);
    expect(asked).toMatchObject({
      scope: 'openid',
      response_type: 'code',
      code_challenge_method: 'S256',
      redirect_uri: 'https://api.test/auth/google/callback',
    });
    const body = new URLSearchParams(String(token.mock.calls[0]?.[1]?.body));
    expect(await challenge(body.get('code_verifier') ?? '')).toBe(asked.code_challenge);
    expect(body.get('client_secret')).toBe('client-secret');
    expect(to.href).not.toContain('client-secret');
  });

  it('comes back with a one-time code, which opens a session', async () => {
    const { end } = await visit();
    expect(end).toMatch(TOKEN);
    const answer = await trade(end);
    expect(await answer.json()).toEqual({ token: expect.stringMatching(TOKEN) });
    expect((await trade(end)).status).toBe(401);
  });

  it('keeps nothing in clear: no id of Google, no state, code, token or address', async () => {
    const { to, end } = await visit({ name: 'Dana', email: 'dana@example.com' });
    const kept = () =>
      ['users', 'sessions', 'sign_ins', 'sign_in_codes', 'counters']
        .map((table) => JSON.stringify(env.DB.raw.prepare(`SELECT * FROM ${table}`).all()))
        .join();
    const { token }: { token: string } = await (await trade(end)).json();
    await begin();
    await call('/auth/google?device=' + 'a'.repeat(64), {
      headers: { 'CF-Connecting-IP': '10.0.0.7' },
    });
    for (const secret of ['1234567890', 'ana', SECRET, end, token, to.searchParams.get('state')])
      expect(kept()).not.toContain(secret);
    expect(kept()).not.toContain('10.0.0.7');
  });

  it.each<[string, Record<string, unknown>, number?]>([
    ['another issuer', { iss: 'https://evil.test' }],
    ['another audience', { aud: 'another-client' }],
    ['an expired token', { exp: Math.floor(Date.now() / 1000) - 5 }],
    ['no expiry', { exp: undefined }],
    ['another nonce', { nonce: 'another' }],
    ['no id', { sub: '' }],
    ['a refusal of Google', {}, 400],
  ])('refuses %s', async (_, claims, status) => {
    expect((await visit(claims, status)).end).toBe('failed');
    expect(count('users')).toBe(0);
  });

  it('refuses a state that is forged, replayed or old, and a sign-in that was cancelled', async () => {
    const back = async (query: string) => endOf(await call(`/auth/google/callback?${query}`));
    expect(await back('code=abc&state=forged')).toBe('expired');
    expect(await back('code=abc')).toBe('expired');
    const { callback } = await visit();
    expect(endOf(await call(callback))).toBe('expired');
    const cancelled = new URL(locationOf(await begin())).searchParams.get('state');
    expect(await back(`error=access_denied&state=${cancelled}`)).toBe('cancelled');
    const old = new URL(locationOf(await begin())).searchParams.get('state');
    later(11 * MINUTE);
    expect(await back(`code=abc&state=${old}`)).toBe('expired');
  });

  it('gives the session only to the browser that began, and only for two minutes', async () => {
    const { end } = await visit();
    expect((await trade(end, 'b2'.repeat(32))).status).toBe(401);
    for (const wrong of ['', 'x', null, { $ne: 1 }]) {
      expect((await trade(wrong)).status).toBe(400);
      expect((await trade(end, wrong)).status).toBe(400);
    }
    // A field it does not know is refused, and the code is not spent on it.
    const more = await send('/auth/session', { code: end, secret: SECRET, player: 1 });
    expect(more.status).toBe(400);
    expect(count('sign_in_codes')).toBe(1);
    later(3 * MINUTE);
    Object.assign(env, deployedLimiters());
    expect((await trade(end)).status).toBe(401);
  });

  it('sends people to the site alone, whatever the address asks', async () => {
    const answer = await call('/auth/google?device=x&back=https://evil.test&redirect_uri=x');
    expect(locationOf(answer)).toBe(`${SITE}/pantheon/#/signed-in/failed`);
  });

  it('is unavailable without its secrets, or with a weak key', async () => {
    for (const key of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'ACCOUNT_PEPPER'] as const) {
      const value = env[key];
      env[key] = key === 'ACCOUNT_PEPPER' ? 'short' : undefined;
      expect(endOf(await begin())).toBe('unavailable');
      expect(endOf(await call('/auth/google/callback?code=a&state=b'))).toBe('unavailable');
      env[key] = value;
    }
    expect((await call('/league')).status).toBe(200);
  });

  it('leads back to the site when the server itself fails, and counts the failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const to = new URL(locationOf(await begin()));
    env.DB.raw.exec('DROP TABLE sign_ins');
    expect(endOf(await begin())).toBe('failed');
    const state = to.searchParams.get('state');
    expect(endOf(await call(`/auth/google/callback?code=a&state=${state}`))).toBe('failed');
    expect(env.DB.raw.prepare('SELECT path FROM server_errors ORDER BY path').all()).toEqual([
      { path: 'GET /auth/google' },
      { path: 'GET /auth/google/callback' },
    ]);
  });

  it('allows ten starts a minute from one address, and keeps nothing of it', async () => {
    for (let i = 0; i < 10; i++) expect(endOf(await call('/auth/google?device=x'))).toBe('failed');
    for (let i = 0; i < 10; i++) expect((await begin()).status).toBe(302);
    // Refused before a state is kept, and still sent back to the site: it is a person's own tab.
    expect(endOf(await begin())).toBe('failed');
    expect(count('sign_ins')).toBe(10);
    expect(env.DB.raw.prepare('SELECT * FROM counters').all()).toEqual([]);
    // Counted by the day alone, with nothing of who was refused.
    await begin();
    expect(env.DB.raw.prepare('SELECT * FROM refusals').all()).toEqual([
      { day: new Date().toISOString().slice(0, 10), count: 2 },
    ]);
  });
});

describe('an account', () => {
  it('is the same one at every sign-in, and is told its code and whether it is an admin', async () => {
    const code = await codeOf('1234567890');
    expect(await (await as(await signIn(), '/me')).json()).toEqual({
      code,
      admin: false,
      player: null,
      manager: false,
    });
    await signIn();
    expect(count('users')).toBe(1);
    const owner = await admin();
    expect(await (await as(owner, '/me')).json()).toMatchObject({ admin: true });
  });

  it('is nobody without a session, with a wrong one, an old one or after signing out', async () => {
    expect((await call('/me')).status).toBe(401);
    for (const token of ['', 'x', 'a'.repeat(43)])
      expect((await as(token, '/me')).status).toBe(401);
    const token = await signIn();
    expect((await as(token, '/auth/session', 'DELETE')).status).toBe(204);
    expect((await as(token, '/me')).status).toBe(401);
    const other = await signIn();
    later(366 * 24 * 60 * MINUTE);
    expect((await as(other, '/me')).status).toBe(401);
  });

  it('is deleted on request, with everything of it', async () => {
    const token = await signIn();
    await visit();
    expect((await as(token, '/me', 'DELETE')).status).toBe(204);
    expect(['users', 'sessions', 'sign_in_codes'].map(count)).toEqual([0, 0, 0]);
    expect((await as(token, '/me')).status).toBe(401);
  });
});
