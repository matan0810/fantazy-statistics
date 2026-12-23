import { useState } from 'react';
import { beginSignIn } from '../../admin/account';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import styles from '../Admin.module.css';

/** The one sign-in of the site: the owner's. Visitors have nothing to sign in for. */
export function SignIn({ problem }: { problem?: string }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const go = () => {
    setLeaving(true);
    beginSignIn().catch(() => {
      setLeaving(false);
      setFailed(true);
    });
  };
  const message = failed ? t.admin.signInErrors.failed : problem;
  return (
    <div className={styles.gate}>
      <h1 className={styles.title}>{t.admin.title}</h1>
      <p>{t.admin.signInText}</p>
      {message && <p role="alert">{message}</p>}
      <Button variant="primary" onClick={go} disabled={leaving}>
        {t.admin.signIn}
      </Button>
      <a className={styles.link} href="#/privacy">
        {t.privacy.title}
      </a>
    </div>
  );
}
