import { useEffect, useRef, useState } from 'react';
import { saveSeason } from '../../admin/api';
import { check } from '../../admin/draft';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { useDraft } from '../../hooks/useDraft';
import { goTo } from '../../hooks/useRoute';
import { useSending } from '../../hooks/useSending';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Ask } from './Ask';
import { errorText } from './errorText';
import { momentOf } from './moment';
import { Preview } from './Preview';
import { SeasonForm } from './SeasonForm';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  id: number | null;
  /** When the season locks; a new one has yet to begin its time. */
  until?: number;
}

/** A season being added (no id yet) or corrected: typed, looked at as it will be, published. */
export function SeasonEditor({ token, id, until }: Props) {
  const { t, name, language } = useI18n();
  const league = useLeague();
  const { draft, touched, outdated, change, startOver, forget } = useDraft(league, id);
  const [previewing, setPreviewing] = useState(false);
  const [asking, setAsking] = useState(false);
  /** What is missing or wrong in what was typed. */
  const [wrong, setWrong] = useState<string | null>(null);
  const { busy, error, clear, send } = useSending();
  const top = useRef<HTMLHeadingElement>(null);
  const checked = check(draft, league, id);

  useEffect(() => {
    top.current?.scrollIntoView({ block: 'center' });
  }, [previewing]);

  const forgive = () => {
    setWrong(null);
    clear();
  };
  const look = () => {
    if ('season' in checked) {
      setWrong(null);
      setPreviewing(true);
      return;
    }
    const player = checked.player !== undefined && playerById(league, checked.player);
    const text = t.admin.problems[checked.problem];
    setWrong(player ? `${name(player)}: ${text}` : text);
  };
  const publish = async () => {
    if (!('season' in checked)) return;
    const saved = await leagueStore.follow(
      saveSeason(token, id, leagueStore.revision(), checked.season),
    );
    forget();
    goTo(routeHash({ name: 'season', id: saved.season }));
  };
  const problem = wrong ?? (error === null ? null : errorText(t, error));

  return (
    <>
      <h1 className={styles.title} ref={top}>
        {previewing ? t.admin.preview : id === null ? t.admin.newSeason : t.admin.correctTitle}
      </h1>
      {until !== undefined && <p>{t.admin.openUntil(momentOf(language, until))}</p>}
      {previewing && 'season' in checked ? (
        <Preview league={checked.league} season={checked.season} />
      ) : (
        <SeasonForm
          token={token}
          league={league}
          draft={draft}
          onChange={(step) => {
            forgive();
            change(step);
          }}
        />
      )}
      <div className={styles.bar}>
        {(outdated || problem) && <p role="alert">{outdated ? t.admin.outdated : problem}</p>}
        {previewing ? (
          <>
            <Button
              variant="primary"
              disabled={busy || outdated}
              onClick={() => void send(publish)}
            >
              {busy ? t.admin.publishing : t.admin.publish}
            </Button>
            <Button disabled={busy} onClick={() => setPreviewing(false)}>
              {t.admin.back}
            </Button>
          </>
        ) : (
          <>
            <Button variant="primary" onClick={look}>
              {t.admin.toPreview}
            </Button>
            {touched && (
              <Button variant="quiet" onClick={() => setAsking(true)}>
                {t.admin.startOver}
              </Button>
            )}
          </>
        )}
      </div>
      {asking && (
        <Ask
          danger
          title={t.admin.startOver}
          yes={t.admin.startOver}
          onYes={() => {
            forgive();
            startOver();
            setAsking(false);
          }}
          onClose={() => setAsking(false)}
        >
          <p>{t.admin.startOverText}</p>
        </Ask>
      )}
    </>
  );
}
