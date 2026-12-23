import { useI18n } from '../../i18n/context';
import { AccountActions } from './AccountActions';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  code: string;
  onLeave: () => void;
}

/** Signed in, but nobody the server knows as an admin: the code is how the owner adds them. */
export function NotAdmin({ token, code, onLeave }: Props) {
  const { t } = useI18n();
  return (
    <div className={styles.gate}>
      <h1 className={styles.title}>{t.admin.notAdmin}</h1>
      <p>{t.admin.notAdminText}</p>
      <p className={styles.code} dir="ltr">
        {code}
      </p>
      <AccountActions token={token} onLeave={onLeave} />
    </div>
  );
}
