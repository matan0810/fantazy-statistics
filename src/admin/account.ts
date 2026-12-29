import { DEVICE_SECRET } from '../../shared/account';
import { randomHex, sha256 } from '../../shared/hash';
import { endSession, openSession } from './api';
import { SAVED } from '../saved';
import { drop, keep } from '../storage';
import { readText, readToken } from './token';

/** The pages that ask for one, and no other: the admin's, a link to join and the medals. */
const BACK = /^#\/(?:admin(?:\/(?:players|\d{1,6}))?|my-medal|join\/(?:\d{1,6}|group)\/[\w-]{43})$/;
export const ADMIN = '#/admin';

export const signInBack = () => readText(SAVED.signInFor, BACK) ?? ADMIN;

/** Without a place to keep them there is no coming back from Google. */
function mustKeep(key: string, value: string) {
  if (!keep(key, value)) throw new Error('Nothing can be kept on this device');
}

/** Off to Google, through the server, and back. Throws where nothing can be stored. */
export async function beginSignIn(back: string): Promise<void> {
  const secret = randomHex();
  mustKeep(SAVED.signIn, secret);
  mustKeep(SAVED.signInFor, back);
  window.location.assign(`${__API_ORIGIN__}/auth/google?device=${await sha256(secret)}`);
}

/**
 * Trades the one-time code Google's sign-in came back with for a session on this device, in
 * place of the one before it. Says which page to go back to.
 */
export async function finishSignIn(code: string): Promise<string> {
  const secret = readText(SAVED.signIn, DEVICE_SECRET);
  if (!secret) throw new Error('No sign-in was begun here');
  drop(SAVED.signIn);
  const before = readToken();
  mustKeep(SAVED.account, await openSession(code, secret));
  if (before) await endSession(before).catch(() => undefined);
  const back = signInBack();
  drop(SAVED.signInFor);
  return back;
}
