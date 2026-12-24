import { TOKEN } from '../../shared/account';
import { readStored } from '../hooks/storage';

/** The session on this device, of an admin or a player. Keys keep the site's first name. */
export const ACCOUNT_KEY = 'hall-of-fame:account';

export const read = (key: string, form: RegExp): string | null => {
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
