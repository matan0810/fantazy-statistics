import { useState } from 'react';
import { TAKE_BACK_MS } from '../../../shared/lock';
import { sameSeason, seasonDoc } from '../../../shared/seasonDoc';
import { undoChange, type Change, type Overview } from '../../admin/api';
import { seasonLabel } from '../../domain/competitions';
import { playerById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Differences } from './Differences';
import { errorText } from './errorText';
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
 * Opened by a button: what was changed and when, each with a way back while its season is open and nothing changed
 * it since.
 */
export function ChangeLog({ token, overview, error, onUndone }: Props) {
  const { t, language, name } = useI18n();
  const league = useLeague();
  const [shown, setShown] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const changes = overview?.changes;
  const problem = failure ?? error;

  const undo = async (id: number) => {
    setBusy(true);
    setFailure(null);
    try {
      const { revision } = await undoChange(token, id);
      await leagueStore.reach(revision);
      await onUndone();
    } catch (reason) {
      setFailure(reason);
    }
    setBusy(false);
  };

  const [looked] = useState(Date.now);
  const canUndo = ({ season, at, after, undoes, opening, site }: Change) => {
    if (site) return false;
    const now = seasonDoc(league, season);
    const open = !now || overview?.open.some((o) => o.season === season);
    const fresh = undoes === null && looked - at < TAKE_BACK_MS;
    return !opening && (open || fresh) && sameSeason(now, after);
  };
  const what = ({ before, after, undoes, opening, site, player: id }: Change) => {
    const player = id === null ? undefined : playerById(league, id);
    if (site) return player ? `${t.admin.acts[site]}: ${name(player)}` : t.admin.acts[site];
    const season = after ?? before;
    const label = season
      ? `${t.competition[season.competition]} ${seasonLabel(season.year, season.competition)}`
      : '';
    if (opening) return t.admin.opened(label);
    if (undoes !== null) return t.admin.undone(label);
    return before ? t.admin.corrected(label) : t.admin.added(label);
  };
  return (
    <section className={styles.block} aria-labelledby="log">
      <h2 id="log">{t.admin.log}</h2>
      {!shown && <Button onClick={() => setShown(true)}>{t.admin.logShow}</Button>}
      {problem !== null && <p role="alert">{errorText(t, problem)}</p>}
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
                {change.site && change.by && <small>{t.admin.by(change.by)}</small>}
              </span>
              {canUndo(change) && (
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
