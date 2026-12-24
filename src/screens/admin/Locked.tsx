import { useState } from 'react';
import { ADMIN, beginSignIn } from '../../admin/account';
import { seasonLabel } from '../../domain/competitions';
import { seasonById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { FixValue } from './FixValue';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  id: number;
  /** Until when one correction may be made; null before confirming with Google. */
  until: number | null;
}

/** In place of the form, for a season of the past: it never opens, one value can be corrected. */
export function Locked({ token, id, until }: Props) {
  const { t } = useI18n();
  const season = seasonById(useLeague(), id);
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.form}>
      <h1 className={styles.title}>{t.admin.lockedTitle}</h1>
      {season && (
        <p>
          {t.competition[season.competition]} {seasonLabel(season.year, season.competition)}
        </p>
      )}
      <p className={styles.hint}>{t.admin.lockedText}</p>
      {until === null ? (
        <>
          <p className={styles.hint}>{t.admin.confirmText}</p>
          {failed && <p role="alert">{t.admin.signInErrors.failed}</p>}
          <div className={styles.actions}>
            <Button onClick={() => void beginSignIn(`${ADMIN}/${id}`).catch(() => setFailed(true))}>
              {t.admin.confirm}
            </Button>
          </div>
        </>
      ) : (
        <FixValue token={token} id={id} />
      )}
    </div>
  );
}
