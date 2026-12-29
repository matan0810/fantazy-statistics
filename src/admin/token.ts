import { TOKEN } from '../../shared/account';
import { SAVED } from '../saved';
import { load } from '../storage';

/** A text kept on the device, or null when there is none of this form. */
export const readText = (key: string, form: RegExp) =>
  load<string | null>(key, null, (v) => (typeof v === 'string' && form.test(v) ? v : undefined));

export const readToken = () => readText(SAVED.account, TOKEN);
