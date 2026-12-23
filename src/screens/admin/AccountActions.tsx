import { useState } from 'react';
import { deleteAccount, endSession } from '../../admin/api';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

/** Signing out, and deleting the account the server keeps. */
export function AccountActions({ token, onLeave }: { token: string; onLeave: () => void }) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Signed out here even when the server cannot be told: its session is of no use without the token.
  const signOut = () =>
    void endSession(token)
      .catch(() => undefined)
      .then(onLeave);
  const remove = () => {
    deleteAccount(token).then(onLeave, (reason: unknown) => setError(errorText(t, reason)));
  };
  return (
    <div className={styles.actions}>
      <Button variant="quiet" onClick={signOut}>
        {t.admin.signOut}
      </Button>
      <Button variant="quiet" onClick={() => setAsking(true)}>
        {t.admin.deleteAccount}
      </Button>
      <Dialog open={asking} title={t.admin.deleteAccount} onClose={() => setAsking(false)}>
        <div className={styles.ask}>
          <p>{t.admin.deleteAccountText}</p>
          {error && <p role="alert">{error}</p>}
          <Button onClick={remove}>{t.admin.deleteAccountYes}</Button>
        </div>
      </Dialog>
    </div>
  );
}
