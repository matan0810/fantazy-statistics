import { useEffect, useRef } from 'react';
import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { summarize } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import styles from './Seasons.module.css';

interface Props {
  seasons: Season[];
  /** The season that is shown. */
  shown: number;
  /** Its champion is about to be revealed, and is not told here first. */
  secret: boolean;
  onPick: (id: number) => void;
}

/**
 * The years of a competition, each with its champion: a column beside the podium, or on a phone a
 * strip over it that a finger moves, where time runs from left to right as everywhere.
 */
export function YearList({ seasons, shown, secret, onPick }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const strip = useRef<HTMLUListElement>(null);
  // On a phone the year may be out of sight, when the address names an old one.
  useEffect(() => {
    const box = strip.current;
    const year = box?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
    if (!box || !year) return;
    const { left, width } = box.getBoundingClientRect();
    box.scrollBy({ left: year.left + year.width / 2 - left - width / 2 });
  }, [shown]);
  return (
    <ul ref={strip} className={styles.years} aria-label={t.seasons}>
      {seasons.map((season) => {
        const { champion } = summarize(league, season);
        return (
          <li key={season.id}>
            <button
              type="button"
              aria-pressed={season.id === shown}
              onClick={() => onPick(season.id)}
            >
              <span className={`${styles.year} num`}>
                {seasonLabel(season.year, season.competition)}
              </span>{' '}
              <span
                className={styles.champion}
                data-hidden={secret && season.id === shown ? '' : undefined}
              >
                {champion && name(champion.player)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
