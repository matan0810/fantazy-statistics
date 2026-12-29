import type { CompetitionId } from '../../shared/types';
import { CompetitionTabs } from '../components/CompetitionTabs';
import { MAIN_COMPETITION } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import { champions, standings } from '../domain/stats';
import { useBeside } from '../hooks/useBeside';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { ButtonLink } from '../ui/ButtonLink';
import room from './Room.module.css';
import { SeasonPodium } from './season/SeasonPodium';
import styles from './seasons/Seasons.module.css';
import { YearList } from './seasons/YearList';
import { YearSteps } from './seasons/YearSteps';

/** The seasons of one competition: the years with their champions, and the podium of one. */
export function SeasonsScreen({
  competition = MAIN_COMPETITION,
  id,
}: {
  competition?: CompetitionId;
  id?: number;
}) {
  const { t } = useI18n();
  const league = useLeague();
  const entries = champions(league, competition);
  const season = (entries.find((e) => e.season.id === id) ?? entries[0])?.season;
  const pick = (next: number) => replaceRoute({ name: 'seasons', competition, id: next });
  const { earlier, later, swipe } = useBeside(
    entries.map((e) => e.season),
    season?.id ?? 0,
    pick,
  );
  return (
    <main className={styles.page}>
      <h1 className={room.title}>{t.nav.seasons}</h1>
      <CompetitionTabs
        value={competition}
        onChange={(next) => replaceRoute({ name: 'seasons', competition: next })}
      />
      {season && (
        <div className={styles.room}>
          <YearList key={competition} entries={entries} shown={season.id} onPick={pick} />
          <div className={styles.show} {...swipe}>
            <SeasonPodium
              competition={competition}
              table={standings(league, season)}
              revealing={false}
            />
            <YearSteps earlier={earlier} later={later} onPick={pick}>
              <ButtonLink variant="primary" href={routeHash({ name: 'season', id: season.id })}>
                {t.toFullSeason}
              </ButtonLink>
            </YearSteps>
          </div>
        </div>
      )}
    </main>
  );
}
