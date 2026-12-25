import { useState } from 'react';
import { deleteAccount } from '../../admin/api';
import { forgetRole } from '../../admin/role';
import { forgetToken } from '../../admin/token';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { errorText } from '../admin/errorText';
import lines from '../../ui/Lines.module.css';
import styles from '../Admin.module.css';

/**
 * Deleting the account cannot be undone, so it takes a word to be typed, and it is the last line
 * of the settings, away from anything a player does every day.
 */
export function DeleteAccount({ token, onLeave }: { token: string; onLeave: () => void }) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const meant = word.trim().toLowerCase() === t.admin.deleteWord.toLowerCase();
  const close = () => {
    setAsking(false);
    setWord('');
    setError(null);
  };
  const remove = async () => {
    setBusy(true);
    try {
      await deleteAccount(token);
      forgetToken();
      forgetRole();
      onLeave();
    } catch (reason) {
      setError(errorText(t, reason));
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className={`${lines.row} ${lines.faint}`}
        onClick={() => setAsking(true)}
      >
        {t.admin.deleteAccount}
      </button>
      <Dialog open={asking} title={t.admin.deleteAccount} onClose={close}>
        <div className={styles.ask}>
          <p>{t.admin.deleteAccountText}</p>
          <label className={styles.field}>
            <span>{t.admin.deleteType(t.admin.deleteWord)}</span>
            <input value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            <Button variant="primary" onClick={close}>
              {t.cancel}
            </Button>
            <Button disabled={!meant || busy} onClick={() => void remove()}>
              {t.admin.deleteAccountYes}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
