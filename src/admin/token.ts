import { TOKEN } from '../../shared/account';
import { readStored } from '../hooks/storage';
import { SAVED } from '../saved';

export const read = (key: string, form: RegExp): string | null => {
  try {
    return readStored<string | null>(localStorage.getItem(key), null, (v) =>
      typeof v === 'string' && form.test(v) ? v : undefined,
    );
  } catch {
    return null;
  }
};

export const readToken = () => read(SAVED.account, TOKEN);

export function forgetToken() {
  try {
    localStorage.removeItem(SAVED.account);
  } catch {
    // Nothing could be stored, so there is nothing to forget.
  }
}
