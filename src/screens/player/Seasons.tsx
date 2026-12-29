import type { CompetitionId } from '../../../shared/types';
import { FilterLine } from '../../components/FilterLine';
import type { PlayerView } from '../../domain/routes';
import type { Career } from '../../domain/career';
import { replaceRoute } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import styles from '../Player.module.css';
import { CompetitionCareer } from './CompetitionCareer';
import { History } from './History';
import { TeamNames } from './TeamNames';

/** A player's seasons: all of them with every team name, or the path in one competition. */
export function Seasons({ career, competition }: { career: Career; competition?: CompetitionId }) {
  const { t } = useI18n();
  const { player, history } = career;
  const one = career.byCompetition.find((c) => c.competition === competition);
  const text = one ? t.competition[one.competition] : t.counted.all;
  return (
    <>
      <div className={styles.filter}>
        <FilterLine<PlayerView>
          single
          label={t.pickCompetition}
          text={text}
          options={[
            { value: 'seasons', label: t.counted.all, on: !one },
            ...career.byCompetition.map((c) => ({
              value: c.competition,
              label: t.competition[c.competition],
              on: c === one,
            })),
          ]}
          onPress={(view) => replaceRoute({ name: 'player', id: player.id, view })}
        />
      </div>
      {one && <CompetitionCareer career={one} playerId={player.id} />}
      <History
        key={one?.competition}
        playerId={player.id}
        history={one ? history.filter((h) => h.season.competition === one.competition) : history}
      />
      {!one && (
        <section className={styles.names} aria-labelledby="names-title">
          <h2 id="names-title">{t.teamNames}</h2>
          <p className={styles.since}>{t.teamNamesHint}</p>
          <TeamNames history={history} />
        </section>
      )}
    </>
  );
}
