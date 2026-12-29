import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { Button } from '../../ui/Button';
import { ChevronIcon } from '../../ui/icons';
import styles from './Seasons.module.css';

interface Props {
  season: Season;
  earlier: Season | undefined;
  later: Season | undefined;
  onPick: (id: number) => void;
}

/** The year that is shown, between arrows to the ones beside it: the earlier on the left. */
export function YearSteps({ season, earlier, later, onPick }: Props) {
  const { t } = useI18n();
  const step = (to: Season | undefined, said: string, back: boolean) => (
    <Button
      icon
      disabled={!to}
      aria-label={to ? `${said}: ${seasonLabel(to.year, to.competition)}` : said}
      onClick={() => to && onPick(to.id)}
    >
      <ChevronIcon back={back} />
    </Button>
  );
  return (
    <div>
      <div className={styles.steps} dir="ltr">
        {step(earlier, t.earlier, true)}
        <h2 className={styles.now}>
          <span className="visually-hidden">{t.competition[season.competition]} </span>
          <span className="num">{seasonLabel(season.year, season.competition)}</span>
        </h2>
        {step(later, t.later, false)}
      </div>
      {season.name && <p className={styles.leagueName}>„{isolate(season.name)}”</p>}
    </div>
  );
}
