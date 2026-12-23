import { useState, type SyntheticEvent } from 'react';
import { readReason, REASON } from '../../../shared/lock';
import { unlockSeason } from '../../admin/api';
import { seasonLabel } from '../../domain/competitions';
import { seasonById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  id: number;
  onOpened: () => Promise<void>;
}

/** In place of the form, for a season of the past: opening it takes a reason, for the log. */
export function Locked({ token, id, onOpened }: Props) {
  const { t } = useI18n();
  const season = seasonById(useLeague(), id);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const given = readReason(reason);

  const open = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!given) return;
    setBusy(true);
    setProblem(null);
    try {
      await unlockSeason(token, id, given);
      await onOpened();
    } catch (error) {
      setProblem(errorText(t, error));
      setBusy(false);
    }
  };
  return (
    <form className={styles.form} onSubmit={(event) => void open(event)}>
      <h1 className={styles.title}>{t.admin.lockedTitle}</h1>
      {season && (
        <p>
          {t.competition[season.competition]} {seasonLabel(season.year, season.competition)}
        </p>
      )}
      <p className={styles.hint}>{t.admin.lockedText}</p>
      <label className={styles.field}>
        <span>{t.admin.reason}</span>
        <input
          dir="auto"
          maxLength={REASON.max}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      {problem && <p role="alert">{problem}</p>}
      <div className={styles.actions}>
        <Button type="submit" disabled={busy || !given}>
          {t.admin.unlock}
        </Button>
      </div>
    </form>
  );
}
