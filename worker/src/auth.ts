import { DEVICE_SECRET, type SignInError } from '../../shared/account';
import { isObject } from '../../shared/parse';
import type { Env } from './env';
import { hasPepper, keyed } from './pepper';
import { address, limited } from './rate';
import { giveCode, isAdmin } from './session';
import { isPaused } from './site';
import { first, text } from './sql';
import { base64url, fromBase64url, newToken } from './tokens';

// Sign-in with Google, by the owner's one method for every site (SERVER.md in
// project-template, "Sign-in"): the authorization-code flow with PKCE, run by the Worker, so
// the site loads nothing of Google's. Only `openid` is asked for: no name, no email. The site
// gets a one-time code in its address, never the session (session.ts).

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const ANSWER_MS = 8000;
export const SIGN_IN_MS = 10 * 60 * 1000;

const redirect = (to: string) =>
  new Response(null, {
    status: 302,
    headers: { Location: to, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });

/** Back to the site, always to the one screen that finishes a sign-in: no caller names a place. */
export const toSite = (env: Env, end: string | { error: SignInError }) =>
  redirect(`${env.SITE_URL}#/signed-in/${typeof end === 'string' ? end : end.error}`);

const callbackUrl = (request: Request) => `${new URL(request.url).origin}/auth/google/callback`;

/** PKCE's S256 challenge of a verifier (RFC 7636). */
export async function challenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

/**
 * What Google must repeat inside the ID token, so a token of another sign-in is refused. Made
 * from the state under the Worker's key, so there is nothing more to keep.
 */
const nonceOf = (env: Env, state: string) => keyed(env, `nonce:${state}`);

/** GET /auth/google?device=<hash>: off to Google, for the browser that holds the secret of `device`. */
export async function startSignIn(request: Request, env: Env): Promise<Response> {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !hasPepper(env))
    return toSite(env, { error: 'unavailable' });
  const device = new URL(request.url).searchParams.get('device') ?? '';
  if (!DEVICE_SECRET.test(device)) return toSite(env, { error: 'failed' });
  await limited(env, 'SIGN_IN_LIMITER', address(request), 'sign-in');
  const state = newToken();
  const verifier = newToken();
  await env.DB.prepare(
    'INSERT INTO sign_ins (state_hash, verifier, device, created_at) VALUES (?1, ?2, ?3, ?4)',
  )
    .bind(await keyed(env, state), verifier, device, Date.now())
    .run();
  const query = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: callbackUrl(request),
    response_type: 'code',
    scope: 'openid',
    state,
    nonce: await nonceOf(env, state),
    code_challenge: await challenge(verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return redirect(`${AUTH_URL}?${query}`);
}

/** Google's id for the person, from an ID token whose every claim that matters here is right. */
function readIdToken(token: unknown, clientId: string, nonce: string, now: number) {
  try {
    const payload = typeof token === 'string' ? (token.split('.')[1] ?? '') : '';
    const claims: unknown = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    if (!isObject(claims)) return undefined;
    const { iss, aud, exp, sub } = claims;
    if (!ISSUERS.some((issuer) => issuer === iss) || aud !== clientId) return undefined;
    if (claims.nonce !== nonce || typeof exp !== 'number' || exp * 1000 < now) return undefined;
    return typeof sub === 'string' && sub && sub.length <= 255 ? sub : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The ID token Google gives for its code, or undefined when it gives none. It comes straight from
 * Google over TLS, which OpenID Connect (Core, 3.1.3.7) lets a server trust without checking its
 * signature; `readIdToken` checks its claims all the same.
 */
async function exchange(fields: Record<string, string>): Promise<unknown> {
  try {
    const answer = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...fields, grant_type: 'authorization_code' }),
      signal: AbortSignal.timeout(ANSWER_MS),
    });
    const body: unknown = answer.ok ? await answer.json() : null;
    return isObject(body) ? body.id_token : undefined;
  } catch {
    return undefined;
  }
}

/** GET /auth/google/callback: back from Google, with a code or with nothing. */
export async function finishSignIn(request: Request, env: Env): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const state = params.get('state') ?? '';
  const now = Date.now();
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: secret } = env;
  if (!clientId || !secret || !hasPepper(env)) return toSite(env, { error: 'unavailable' });
  const started = await first(
    env.DB.prepare(
      'DELETE FROM sign_ins WHERE state_hash = ?1 AND created_at >= ?2 RETURNING verifier, device',
    ).bind(await keyed(env, state), now - SIGN_IN_MS),
  );
  if (!started) return toSite(env, { error: 'expired' });
  const code = params.get('code');
  if (!code) return toSite(env, { error: 'cancelled' });
  const idToken = await exchange({
    code,
    client_id: clientId,
    client_secret: secret,
    redirect_uri: callbackUrl(request),
    code_verifier: text(started, 'verifier'),
  });
  const sub = readIdToken(idToken, clientId, await nonceOf(env, state), now);
  if (!sub) return toSite(env, { error: 'failed' });
  const user = await keyed(env, `google:${sub}`);
  // An admin always comes in, or nobody could allow it again.
  if (!isAdmin(env, user) && (await isPaused(env.DB))) return toSite(env, { error: 'paused' });
  return toSite(env, await giveCode(env, user, text(started, 'device'), now));
}
