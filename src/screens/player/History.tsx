import { useState } from 'react';
import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import type { HistoryEntry } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { CompetitionTag, RankBadge } from '../../ui/Badges';
import { Button } from '../../ui/Button';
import { Go } from '../../ui/Go';
import styles from '../Player.module.css';

const PREVIEW = 8;

/** Every season a player took part in, newest first; the older ones on demand. */
export function History({ history }: { history: HistoryEntry[] }) {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(false);
  return (
    <>
      <ul className={styles.history}>
        {(showAll ? history : history.slice(0, PREVIEW)).map((h) => (
          <li key={h.season.id}>
            <a
              className={`${styles.entry} lit`}
              href={routeHash({ name: 'season', id: h.season.id })}
            >
              <RankBadge rank={h.result.rank} />
              <span className={styles.entryMain}>
                <span className={styles.entryTitle}>
                  <CompetitionTag id={h.season.competition} />
                  <span className="num">{seasonLabel(h.season.year, h.season.competition)}</span>
                </span>
                <span className={styles.entryTeam}>
                  {isolate(h.result.team ?? t.noTeamName)}, {t.ofField(h.field)}
                </span>
              </span>
              <span
                className={`${styles.entryPoints} num ${h.result.points === null ? styles.faint : ''}`}
              >
                {h.result.points ?? '—'}
              </span>
              <Go />
            </a>
          </li>
        ))}
      </ul>
      {history.length > PREVIEW && (
        <div className={styles.more}>
          <Button onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
            {showAll ? t.showFewer : t.showAllSeasons(history.length)}
          </Button>
        </div>
      )}
    </>
  );
}
