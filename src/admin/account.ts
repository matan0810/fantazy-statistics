import { DEVICE_SECRET } from '../../shared/account';
import { sha256 } from '../../shared/hash';
import { endSession, openSession } from './api';
import { ACCOUNT_KEY, read, readToken } from './token';

/** Kept only while signing in: proof that this browser is the one that began. */
const SECRET_KEY = 'hall-of-fame:sign-in';

/** The page a sign-in was begun on, to come back to. */
const BACK_KEY = 'hall-of-fame:sign-in-for';
/** The pages that ask for one, and no other: the admin's, a link to join, the medals and the account. */
const BACK =
  /^#\/(?:admin(?:\/(?:players|\d{1,6}))?|my-medal|account|join\/(?:\d{1,6}|group)\/[\w-]{43})$/;
export const ADMIN = '#/admin';

export const signInBack = () => read(BACK_KEY, BACK) ?? ADMIN;

/** Off to Google, through the server, and back. Throws where nothing can be stored. */
export async function beginSignIn(back: string): Promise<void> {
  const secret = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  localStorage.setItem(SECRET_KEY, JSON.stringify(secret));
  localStorage.setItem(BACK_KEY, JSON.stringify(back));
  window.location.assign(`${__API_ORIGIN__}/auth/google?device=${await sha256(secret)}`);
}

/**
 * Trades the one-time code Google's sign-in came back with for a session on this device, in
 * place of the one before it. Says which page to go back to.
 */
export async function finishSignIn(code: string): Promise<string> {
  const secret = read(SECRET_KEY, DEVICE_SECRET);
  if (!secret) throw new Error('No sign-in was begun here');
  localStorage.removeItem(SECRET_KEY);
  const before = readToken();
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(await openSession(code, secret)));
  if (before) await endSession(before).catch(() => undefined);
  const back = signInBack();
  localStorage.removeItem(BACK_KEY);
  return back;
}
