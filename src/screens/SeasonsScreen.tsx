import type { CompetitionId } from '../../shared/types';
import { COMPETITIONS, MAIN_COMPETITION } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import { champions, standings } from '../domain/stats';
import { replaceRoute } from '../hooks/useRoute';
import { useSwipe } from '../hooks/useSwipe';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { ButtonLink } from '../ui/Button';
import { Segmented } from '../ui/Segmented';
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
  const at = Math.max(
    0,
    entries.findIndex((e) => e.season.id === id),
  );
  const season = entries[at]?.season;
  const later = entries[at - 1]?.season;
  const earlier = entries[at + 1]?.season;
  const pick = (next: number) => replaceRoute({ name: 'seasons', competition, id: next });
  // As in a season's own page: the later years lie to the right, and a finger draws them in.
  const swipe = useSwipe((to) => {
    const next = to === 'left' ? later : earlier;
    if (next) pick(next.id);
  });
  return (
    <main className={styles.page}>
      <h1 className={room.title}>{t.nav.seasons}</h1>
      <Segmented
        label={t.pickCompetition}
        value={competition}
        onChange={(next) => replaceRoute({ name: 'seasons', competition: next })}
        options={COMPETITIONS.map((c) => ({ value: c.id, label: t.competitionShort[c.id] }))}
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
