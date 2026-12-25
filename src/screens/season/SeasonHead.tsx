import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import styles from './SeasonNav.module.css';
import { SeasonNav } from './SeasonNav';

interface Props {
  season: Season;
  earlier: Season | undefined;
  later: Season | undefined;
}

/** Which competition and which year, the year between the ones beside it. */
export function SeasonHead({ season, earlier, later }: Props) {
  const { t } = useI18n();
  return (
    <header className={styles.head}>
      <div className={styles.years}>
        <h1>
          <span className={styles.competition}>{t.competition[season.competition]}</span>{' '}
          <span className={`${styles.year} num`}>
            {seasonLabel(season.year, season.competition)}
          </span>
        </h1>
        <SeasonNav earlier={earlier} later={later} />
      </div>
      {season.name && <p className={styles.leagueName}>„{isolate(season.name)}”</p>}
    </header>
  );
}
