import { useState } from 'react';
import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import type { HistoryEntry } from '../../domain/career';
import { useMilestones } from '../../hooks/useMilestones';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { milestoneName } from '../../i18n/milestoneName';
import { RankBadge } from '../../ui/Badges';
import { Button } from '../../ui/Button';
import { Row, Rows } from '../../ui/Row';
import styles from '../Player.module.css';

const PREVIEW = 8;

/** The seasons a player took part in, newest first; the older ones on demand. */
export function History({ playerId, history }: { playerId: number; history: HistoryEntry[] }) {
  const { t } = useI18n();
  const marks = useMilestones(playerId);
  const [showAll, setShowAll] = useState(false);
  return (
    <>
      <Rows>
        {(showAll ? history : history.slice(0, PREVIEW)).map(({ season, result }) => (
          <Row
            key={season.id}
            href={routeHash({ name: 'season', id: season.id })}
            peek
            lead={
              <span className={styles.place} data-first={result.rank === 1 ? '' : undefined}>
                <RankBadge rank={result.rank} />
              </span>
            }
            title={
              <>
                {t.competitionShort[season.competition]}{' '}
                <span className="num">{seasonLabel(season.year, season.competition)}</span>
              </>
            }
            sub={
              <>
                {isolate(result.team ?? t.noTeamName)}
                {marks.has(season.id) && (
                  <span className={styles.marks}>
                    {marks
                      .get(season.id)
                      ?.map((m) => milestoneName(m, t))
                      .join(' · ')}
                  </span>
                )}
              </>
            }
            value={result.points}
          />
        ))}
      </Rows>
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
