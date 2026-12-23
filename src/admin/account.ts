import { DEVICE_SECRET, TOKEN } from '../../shared/account';
import { sha256 } from '../../shared/hash';
import { readStored } from '../hooks/storage';
import { openSession } from './api';

/** The admin's session on this device. Keys keep the site's first name, like all others. */
const ACCOUNT_KEY = 'hall-of-fame:account';
/** Kept only while signing in: proof that this browser is the one that began. */
const SECRET_KEY = 'hall-of-fame:sign-in';

const read = (key: string, form: RegExp): string | null => {
  try {
    return readStored<string | null>(localStorage.getItem(key), null, (v) =>
      typeof v === 'string' && form.test(v) ? v : undefined,
    );
  } catch {
    return null;
  }
};

export const readToken = () => read(ACCOUNT_KEY, TOKEN);

export function forgetToken() {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
  } catch {
    // Nothing could be stored, so there is nothing to forget.
  }
}

/** Off to Google, through the server. Throws where nothing can be stored. */
export async function beginSignIn(): Promise<void> {
  const secret = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  localStorage.setItem(SECRET_KEY, JSON.stringify(secret));
  window.location.assign(`${__API_ORIGIN__}/auth/google?device=${await sha256(secret)}`);
}

/** Trades the one-time code Google's sign-in came back with for a session on this device. */
export async function finishSignIn(code: string): Promise<void> {
  const secret = read(SECRET_KEY, DEVICE_SECRET);
  if (!secret) throw new Error('No sign-in was begun here');
  localStorage.removeItem(SECRET_KEY);
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(await openSession(code, secret)));
}
