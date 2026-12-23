import { useCallback, useEffect, useState } from 'react';
import { sameSeason, seasonDoc } from '../../../shared/seasonDoc';
import { listChanges, undoChange, type Change } from '../../admin/api';
import { seasonLabel } from '../../domain/competitions';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

/** What was changed and when, each with a way back while nothing changed that season since. */
export function ChangeLog({ token }: { token: string }) {
  const { t, language } = useI18n();
  const league = useLeague();
  const [changes, setChanges] = useState<Change[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const failed = useCallback((reason: unknown) => setError(errorText(t, reason)), [t]);

  useEffect(() => {
    listChanges(token).then(setChanges, failed);
  }, [token, failed]);

  const undo = async (id: number) => {
    setBusy(true);
    setError(null);
    try {
      const { revision } = await undoChange(token, id);
      await leagueStore.reach(revision);
      setChanges(await listChanges(token));
    } catch (reason) {
      failed(reason);
    }
    setBusy(false);
  };

  const when = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });
  const what = ({ before, after, undoes }: Change) => {
    const season = after ?? before;
    const label = season
      ? `${t.competition[season.competition]} ${seasonLabel(season.year, season.competition)}`
      : '';
    if (undoes !== null) return t.admin.undone(label);
    return before ? t.admin.corrected(label) : t.admin.added(label);
  };
  return (
    <section className={styles.block} aria-labelledby="log">
      <h2 id="log">{t.admin.log}</h2>
      {error && <p role="alert">{error}</p>}
      {!changes && !error && <p role="status">{t.loading}</p>}
      {changes?.length === 0 && <p>{t.admin.logEmpty}</p>}
      {changes && changes.length > 0 && (
        <ol className={styles.log}>
          {changes.map((change) => (
            <li key={change.id}>
              <span>
                {what(change)}
                <time dateTime={new Date(change.at).toISOString()}>{when.format(change.at)}</time>
              </span>
              {sameSeason(seasonDoc(league, change.season), change.after) && (
                <Button disabled={busy} onClick={() => void undo(change.id)}>
                  {t.admin.undo}
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
