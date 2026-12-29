import { useMemo } from 'react';
import type { SeasonDoc } from '../../../shared/seasonDoc';
import type { League } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { summarize } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { SeasonPodium } from '../season/SeasonPodium';
import { Standings } from '../season/Standings';
import styles from '../Admin.module.css';

/** The season as everyone will see it, with the site's own podium and table. Only to look at. */
export function Preview({ league, season }: { league: League; season: SeasonDoc }) {
  const { t } = useI18n();
  const table = useMemo(() => {
    const at = league.seasons.find(
      (s) => s.competition === season.competition && s.year === season.year,
    );
    return at ? summarize(league, at).standings : [];
  }, [league, season]);
  return (
    <div className={styles.preview} inert>
      <h2>
        {t.competition[season.competition]} {seasonLabel(season.year, season.competition)}
      </h2>
      {season.name && <p>{isolate(season.name)}</p>}
      <SeasonPodium competition={season.competition} table={table} revealing={false} />
      <Standings table={table} />
      {season.proofs.length > 0 && <p>{t.admin.pictureCount(season.proofs.length)}</p>}
    </div>
  );
}
