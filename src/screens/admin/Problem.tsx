import { useI18n } from '../../i18n/context';
import { errorText } from './errorText';

interface Props {
  /** Null when all is well, and then nothing is said. */
  error: unknown;
  /** What a refusal means here, by its status, where it means something closer. */
  here?: Partial<Record<number, string>>;
}

/** What went wrong with a call to the server. */
export function Problem({ error, here }: Props) {
  const { t } = useI18n();
  return error === null ? null : <p role="alert">{errorText(t, error, here)}</p>;
}
