import { useMemo } from 'react';
import type { CompetitionId } from '../../shared/types';
import { CompetitionTabs } from '../components/CompetitionTabs';
import { latestSeason, seasonsOf, summarize } from '../domain/stats';
import { seasonShown, type SeasonsRoute } from '../domain/routes';
import { useBeside } from '../hooks/useBeside';
import { usePodiumReveal } from '../hooks/usePodiumReveal';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import room from './Room.module.css';
import { SeasonBoard } from './season/SeasonBoard';
import { SeasonPodium } from './season/SeasonPodium';
import styles from './seasons/Seasons.module.css';
import { YearList } from './seasons/YearList';
import { YearSteps } from './seasons/YearSteps';

/** The seasons of one competition: the years with their champions, and all there is about one. */
export function SeasonsScreen({ route }: { route: SeasonsRoute }) {
  const league = useLeague();
  const season = seasonShown(route, league);
  const { t } = useI18n();
  const seasons = season ? seasonsOf(league, season.competition) : [];
  const summary = useMemo(() => (season ? summarize(league, season) : null), [league, season]);
  const places = new Set(
    summary?.standings.map((p) => p.result.rank).filter((rank) => rank !== null && rank <= 3),
  );
  const { canReveal, revealing, reveal } = usePodiumReveal(season?.id ?? 0, places.size);
  // One page however many years are looked at: a season opened from elsewhere stays one, and so
  // keeps the way back there.
  const show = (competition: CompetitionId, id: number | undefined) =>
    replaceRoute(
      route.name === 'season' && id !== undefined
        ? { name: 'season', id }
        : { name: 'seasons', competition, id },
    );
  const pick = (id: number) => season && show(season.competition, id);
  const { earlier, later, swipe } = useBeside(seasons, season?.id ?? 0, pick);
  if (!season || !summary) return null;

  return (
    <main className={styles.page}>
      <h1 className={room.title}>{t.nav.seasons}</h1>
      <CompetitionTabs
        value={season.competition}
        onChange={(next) =>
          show(next, route.name === 'season' ? latestSeason(league, next)?.id : undefined)
        }
      />
      <div className={styles.room}>
        <YearList
          key={season.competition}
          seasons={seasons}
          shown={season.id}
          secret={revealing}
          onPick={pick}
        />
        <div className={styles.show} {...swipe}>
          <SeasonPodium
            competition={season.competition}
            table={summary.standings}
            revealing={revealing}
          />
          <YearSteps season={season} earlier={earlier} later={later} onPick={pick} />
          <SeasonBoard
            season={season}
            summary={summary}
            hidden={revealing}
            onReveal={canReveal ? reveal : undefined}
          />
        </div>
      </div>
    </main>
  );
}
