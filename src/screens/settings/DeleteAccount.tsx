import { useState } from 'react';
import type { Me } from '../../../shared/account';
import { deleteAccount } from '../../admin/api';
import { useSending } from '../../hooks/useSending';
import { useI18n } from '../../i18n/context';
import lines from '../../ui/Lines.module.css';
import { Ask } from '../admin/Ask';
import { Problem } from '../admin/Problem';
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
  const { busy, error, clear, send } = useSending();
  const meant = word.trim().toLowerCase() === t.admin.deleteWord.toLowerCase();
  // The server deletes all or nothing. With no answer, or a session that is over, it is not
  // known which it was, so those do not promise.
  const { deleteFailed: failed, deleteNoAnswer, deleteEnded } = t.admin;
  const close = () => {
    setAsking(false);
    setWord('');
    clear();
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
      {asking && (
        <Ask
          danger
          title={t.admin.deleteAccount}
          yes={t.admin.deleteAccountYes}
          disabled={!meant || busy}
          onYes={() => void send(() => deleteAccount(token).then(onDeleted))}
          onClose={close}
        >
          <p>{t.admin.deleteAccountText}</p>
          <p>{t.admin.deleteStays}</p>
          {me.player !== null && <p>{t.admin.deletePlayer}</p>}
          <label className={styles.field}>
            <span>{t.admin.deleteType(t.admin.deleteWord)}</span>
            <input value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} />
          </label>
          <Problem
            error={error}
            here={{ 0: deleteNoAnswer, 401: deleteEnded, 500: failed, 503: failed }}
          />
        </Ask>
      )}
    </>
  );
}
