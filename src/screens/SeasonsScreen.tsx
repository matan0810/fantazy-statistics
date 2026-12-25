import type { CompetitionId } from '../../shared/types';
import { COMPETITIONS } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import { champions, standings } from '../domain/stats';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { ButtonLink } from '../ui/Button';
import { Segmented } from '../ui/Segmented';
import room from './Room.module.css';
import { SeasonPodium } from './season/Podium';
import styles from './seasons/Seasons.module.css';
import { YearList } from './seasons/YearList';

/** The seasons of one competition: the years with their champions, and the podium of one. */
export function SeasonsScreen({
  competition = 'ucl',
  id,
}: {
  competition?: CompetitionId;
  id?: number;
}) {
  const { t } = useI18n();
  const league = useLeague();
  const entries = champions(league, competition);
  const { season } = entries.find((e) => e.season.id === id) ?? entries[0] ?? {};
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
          <YearList
            key={competition}
            entries={entries}
            shown={season.id}
            onPick={(next) => replaceRoute({ name: 'seasons', competition, id: next })}
          />
          <div className={styles.show}>
            <SeasonPodium
              competition={competition}
              table={standings(league, season)}
              revealing={false}
            />
            <ButtonLink variant="primary" href={routeHash({ name: 'season', id: season.id })}>
              {t.toFullSeason}
            </ButtonLink>
          </div>
        </div>
      )}
    </main>
  );
}
