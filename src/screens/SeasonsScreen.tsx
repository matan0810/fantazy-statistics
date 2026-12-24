import type { CompetitionId } from '../../shared/types';
import { COMPETITIONS, seasonLabel } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import { champions } from '../domain/stats';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { isolate } from '../i18n/isolate';
import { useLeague } from '../league';
import { Medal } from '../ui/Medal';
import { Row, Rows } from '../ui/Row';
import { Segmented } from '../ui/Segmented';
import styles from './Room.module.css';

/** Every season of one competition with its champion, newest first; each opens its season. */
export function SeasonsScreen({ competition = 'ucl' }: { competition?: CompetitionId }) {
  const { t, name } = useI18n();
  const league = useLeague();
  return (
    <main className={styles.list}>
      <h1 className={styles.title}>{t.nav.seasons}</h1>
      <Segmented
        label={t.pickCompetition}
        value={competition}
        onChange={(id) => replaceRoute({ name: 'seasons', competition: id })}
        options={COMPETITIONS.map((c) => ({ value: c.id, label: t.competitionShort[c.id] }))}
      />
      <Rows>
        {champions(league, competition).map(({ season, champion: { player, result } }) => (
          <Row
            key={season.id}
            href={routeHash({ name: 'season', id: season.id })}
            lead={
              <>
                <span className={`${styles.season} num`}>
                  {seasonLabel(season.year, competition)}
                </span>
                <Medal player={player} size={46} />
              </>
            }
            title={name(player)}
            sub={result.team && isolate(result.team)}
            value={result.points}
          />
        ))}
      </Rows>
    </main>
  );
}
