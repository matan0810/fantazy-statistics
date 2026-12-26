import { DEVICE_SECRET } from '../../shared/account';
import { sha256 } from '../../shared/hash';
import { endSession, openSession } from './api';
import { read, readToken } from './token';
import { SAVED } from '../saved';

/** The pages that ask for one, and no other: the admin's, a link to join and the medals. */
const BACK = /^#\/(?:admin(?:\/(?:players|\d{1,6}))?|my-medal|join\/(?:\d{1,6}|group)\/[\w-]{43})$/;
export const ADMIN = '#/admin';

export const signInBack = () => read(SAVED.signInFor, BACK) ?? ADMIN;

/** Off to Google, through the server, and back. Throws where nothing can be stored. */
export async function beginSignIn(back: string): Promise<void> {
  const secret = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  localStorage.setItem(SAVED.signIn, JSON.stringify(secret));
  localStorage.setItem(SAVED.signInFor, JSON.stringify(back));
  window.location.assign(`${__API_ORIGIN__}/auth/google?device=${await sha256(secret)}`);
}

/**
 * Trades the one-time code Google's sign-in came back with for a session on this device, in
 * place of the one before it. Says which page to go back to.
 */
export async function finishSignIn(code: string): Promise<string> {
  const secret = read(SAVED.signIn, DEVICE_SECRET);
  if (!secret) throw new Error('No sign-in was begun here');
  localStorage.removeItem(SAVED.signIn);
  const before = readToken();
  localStorage.setItem(SAVED.account, JSON.stringify(await openSession(code, secret)));
  if (before) await endSession(before).catch(() => undefined);
  const back = signInBack();
  localStorage.removeItem(SAVED.signInFor);
  return back;
}
