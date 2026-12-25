import { useEffect, useRef, useState } from 'react';
import type { Me } from '../../../shared/account';
import { deleteAccount } from '../../admin/api';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { errorText } from '../admin/errorText';
import lines from '../../ui/Lines.module.css';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  me: Me;
  onDeleted: () => void;
}

/**
 * Deleting the account cannot be undone, so it takes a word to be typed, and it is the last line
 * of the settings, away from anything a player does every day. The procedure is the one of all
 * the owner's sites (project-template, issue 5).
 */
export function DeleteAccount({ token, me, onDeleted }: Props) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // After the dialog's own effect, which opens it with the focus on its first button.
  useEffect(() => {
    if (asking) cancel.current?.focus();
  }, [asking]);
  const meant = word.trim().toLowerCase() === t.admin.deleteWord.toLowerCase();
  const close = () => {
    setAsking(false);
    setWord('');
    setError(null);
  };
  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(token);
      onDeleted();
    } catch (reason) {
      // The server deletes all or nothing. With no answer, or a session that is over, it is not
      // known which it was, so those do not promise.
      const { deleteFailed: failed, deleteNoAnswer, deleteEnded } = t.admin;
      setError(
        errorText(t, reason, { 0: deleteNoAnswer, 401: deleteEnded, 500: failed, 503: failed }),
      );
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className={`${lines.row} ${lines.danger}`}
        onClick={() => setAsking(true)}
      >
        {t.admin.deleteAccount}
      </button>
      <Dialog open={asking} title={t.admin.deleteAccount} onClose={close}>
        <div className={styles.ask}>
          <p>{t.admin.deleteAccountText}</p>
          <p>{t.admin.deleteStays}</p>
          {me.player !== null && <p>{t.admin.deletePlayer}</p>}
          {me.admin && <p>{t.admin.deleteAdmin}</p>}
          <label className={styles.field}>
            <span>{t.admin.deleteType(t.admin.deleteWord)}</span>
            <input value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className={styles.actions}>
            <Button ref={cancel} onClick={close}>
              {t.cancel}
            </Button>
            <Button variant="danger" disabled={!meant || busy} onClick={() => void remove()}>
              {t.admin.deleteAccountYes}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
