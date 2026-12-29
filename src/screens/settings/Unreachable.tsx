import { useI18n } from '../../i18n/context';

/** In place of the account, when the server or this part's own file cannot be reached. */
export function Unreachable() {
  const { t } = useI18n();
  return <p role="alert">{t.admin.errors.offline}</p>;
}
