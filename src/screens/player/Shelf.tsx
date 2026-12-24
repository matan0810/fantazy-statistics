import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import type { HistoryEntry } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { useArt } from '../../ui/art';
import styles from './TrophyCase.module.css';

/** A row of trophies or of place medals in the cabinet. Each opens its season. */
export function Shelf({ entries, kind }: { entries: HistoryEntry[]; kind: 'trophies' | 'medals' }) {
  const { t } = useI18n();
  const { trophy, placeMedal } = useArt();
  return (
    <ul className={styles.shelf} data-kind={kind}>
      {entries.map(({ season, result }) => {
        const { competition } = season;
        const place = result.rank === 2 || result.rank === 3 ? result.rank : 1;
        return (
          <li key={season.id}>
            <a className="shine" href={routeHash({ name: 'season', id: season.id })}>
              <span className="metal">
                {place === 1 ? (
                  <img src={trophy[competition]} width={520} height={585} alt="" loading="lazy" />
                ) : (
                  <img
                    src={placeMedal[competition][place]}
                    width={320}
                    height={480}
                    alt={place === 2 ? t.seconds : t.thirds}
                    loading="lazy"
                  />
                )}
              </span>
              <span className={styles.caption}>
                {(place === 1 ? t.competition : t.competitionShort)[competition]}{' '}
                {seasonLabel(season.year, competition)}
                <span className={styles.team}>{result.team ? isolate(result.team) : ' '}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
