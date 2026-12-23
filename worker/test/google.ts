import { afterEach, expect, vi } from 'vitest';
import { accountCode } from '../../shared/account';
import { hmac, sha256 } from '../../shared/hash';
import { call, env, SITE } from './client';

// A stand-in for Google's two addresses: the test plays the browser, going where the Worker
// sends it, and Google's token address answers with an ID token of the test's claims.

afterEach(() => vi.unstubAllGlobals());

const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** What the browser that signs in keeps. */
export const SECRET = 'a1'.repeat(32);

export const begin = async (secret = SECRET) => call(`/auth/google?device=${await sha256(secret)}`);

export const locationOf = (answer: Response) => answer.headers.get('Location') ?? '';

/** Where a sign-in ended on the site: a code, or the reason there is none. */
export const endOf = (answer: Response) => {
  const start = `${SITE}/pantheon/#/signed-in/`;
  expect(answer.status).toBe(302);
  expect(locationOf(answer).slice(0, start.length)).toBe(start);
  return locationOf(answer).slice(start.length);
};

export function google(claims: Record<string, unknown>, status = 200) {
  const token = vi.fn<typeof fetch>(
    async () =>
      new Response(
        JSON.stringify({
          id_token: `${part({ alg: 'RS256' })}.${part({
            iss: 'https://accounts.google.com',
            aud: env.GOOGLE_CLIENT_ID,
            exp: Math.floor(Date.now() / 1000) + 600,
            sub: '1234567890',
            ...claims,
          })}.signature`,
        }),
        { status },
      ),
  );
  vi.stubGlobal('fetch', token);
  return token;
}

/** To Google and back. `claims` are what Google says, over a right answer. */
export async function visit(claims: Record<string, unknown> = {}, status = 200) {
  const to = new URL(locationOf(await begin()));
  const token = google({ nonce: to.searchParams.get('nonce'), ...claims }, status);
  const callback = `/auth/google/callback?code=abc&state=${to.searchParams.get('state')}`;
  const answer = await call(callback);
  return { to, token, callback, end: endOf(answer) };
}

export const send = (path: string, body: unknown, token = '') =>
  call(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });

export const trade = (code: unknown, secret: unknown = SECRET) =>
  send('/auth/session', { code, secret });

/** A whole sign-in: the session's token. */
export async function signIn(sub = '1234567890'): Promise<string> {
  const answer = await trade((await visit({ sub })).end);
  expect(answer.status).toBe(200);
  const { token }: { token: string } = await answer.json();
  return token;
}

export const as = (token: string, path: string, method = 'GET') =>
  call(path, { method, headers: { Authorization: `Bearer ${token}` } });

/** The code of the account Google's `sub` makes. */
export const codeOf = async (sub: string) =>
  accountCode(await hmac(env.ACCOUNT_PEPPER ?? '', `google:${sub}`));

/** The session of an account that `ADMIN_USERS` names. */
export async function admin(): Promise<string> {
  env.ADMIN_USERS = `0000-0000-0000, ${(await codeOf('the owner')).toUpperCase()}`;
  return signIn('the owner');
}

export const count = (table: string) =>
  Number(env.DB.raw.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n);
