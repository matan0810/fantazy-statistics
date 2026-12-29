import { useState } from 'react';
import { TAKE_BACK_MS } from '../../../shared/lock';
import { sameSeason, seasonDoc } from '../../../shared/seasonDoc';
import { undoChange, type Change, type Overview } from '../../admin/api';
import { useSending } from '../../hooks/useSending';
import { useI18n } from '../../i18n/context';
import { seasonTitle } from '../../i18n/seasonTitle';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Differences } from './Differences';
import { Problem } from './Problem';
import { momentOf } from './moment';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  overview: Overview | null;
  /** Why there is no overview. */
  error: unknown;
  onUndone: () => Promise<void>;
}

/**
 * Opened by a button: what was changed and when, each with a way back while its season is open and
 * nothing changed it since.
 */
export function ChangeLog({ token, overview, error, onUndone }: Props) {
  const { t, language } = useI18n();
  const league = useLeague();
  const [shown, setShown] = useState(false);
  const { busy, error: failure, send } = useSending();
  const changes = overview?.changes;
  const problem = failure ?? error;

  const undo = (id: number) =>
    void send(() => leagueStore.follow(undoChange(token, id)).then(onUndone));

  const [looked] = useState(Date.now);
  const canUndo = ({ season, at, after, undoes, opening, site }: Change) => {
    if (site) return false;
    const now = seasonDoc(league, season);
    const open = !now || (overview?.open.some((o) => o.season === season) ?? false);
    const fresh = undoes === null && looked - at < TAKE_BACK_MS;
    return !opening && (open || fresh) && sameSeason(now, after);
  };
  const what = ({ before, after, undoes, opening, site }: Change) => {
    if (site) return t.admin.acts[site];
    const season = after ?? before;
    const label = season ? seasonTitle(t, season) : '';
    if (opening) return t.admin.opened(label);
    if (undoes !== null) return t.admin.undone(label);
    return before ? t.admin.corrected(label) : t.admin.added(label);
  };
  return (
    <section className={styles.block} aria-labelledby="log">
      <h2 id="log">{t.admin.log}</h2>
      {!shown && <Button onClick={() => setShown(true)}>{t.admin.logShow}</Button>}
      <Problem error={problem} />
      {shown && !changes && problem === null && <p role="status">{t.loading}</p>}
      {shown && changes?.length === 0 && <p>{t.admin.logEmpty}</p>}
      {shown && changes && changes.length > 0 && (
        <ol className={styles.log}>
          {changes.map((change) => (
            <li key={change.id}>
              <span>
                {what(change)}
                {!change.opening && change.before && change.after && (
                  <Differences before={change.before} after={change.after} />
                )}
                <time dateTime={new Date(change.at).toISOString()}>
                  {momentOf(language, change.at)}
                </time>
                {change.by && <small>{t.admin.by(change.by)}</small>}
              </span>
              {canUndo(change) && (
                <Button disabled={busy} onClick={() => undo(change.id)}>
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
