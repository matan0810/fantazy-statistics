import { useState } from 'react';
import { seasonLabel } from '../../domain/competitions';
import type { Encounter } from '../../domain/duel';
import { routeHash } from '../../domain/routes';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Go } from '../../ui/Go';
import styles from './Encounters.module.css';
import { PeekLink } from '../../peek/PeekLink';

/** As many as fit under the two medals; the rest are a press away. */
const FIRST = 6;

/** The seasons two players shared, newest first: each one's place on their side, no more. */
export function Encounters({ list }: { list: Encounter[] }) {
  const { t, name } = useI18n();
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className={styles.list}>
        {(all ? list : list.slice(0, FIRST)).map(({ season, places, winner }) => (
          <li key={season.id}>
            <PeekLink
              className={`${styles.row} lit`}
              href={routeHash({ name: 'season', id: season.id })}
            >
              {places.map(({ player, result }, i) => (
                <span
                  key={player.id}
                  className={`${styles.place} num`}
                  data-won={i === winner ? '' : undefined}
                >
                  <span className="visually-hidden">
                    {name(player)}, {t.rankValue(result.rank ?? 0)}
                  </span>
                  <span aria-hidden="true">{result.rank}</span>
                </span>
              ))}
              <span className={styles.season}>
                {t.competitionShort[season.competition]}{' '}
                <span className="num">{seasonLabel(season.year, season.competition)}</span>
              </span>
              <Go />
            </PeekLink>
          </li>
        ))}
      </ul>
      {!all && list.length > FIRST && (
        <Button className={styles.more} variant="quiet" onClick={() => setAll(true)}>
          {t.duelAll(list.length)}
        </Button>
      )}
    </>
  );
}
