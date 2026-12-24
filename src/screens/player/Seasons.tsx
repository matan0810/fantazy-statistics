import type { CompetitionId } from '../../../shared/types';
import type { Career } from '../../domain/stats';
import { replaceRoute } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { DownIcon } from '../../ui/icons';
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
      <label className={styles.filter}>
        <span>{t.pickCompetition}</span>
        <span className={styles.filterValue}>
          {text}
          <DownIcon />
        </span>
        <select
          value={one?.competition ?? ''}
          onChange={(e) => {
            const id = career.byCompetition.find((c) => c.competition === e.target.value);
            replaceRoute({ name: 'player', id: player.id, view: id?.competition ?? 'seasons' });
          }}
        >
          <option value="">{t.counted.all}</option>
          {career.byCompetition.map((c) => (
            <option key={c.competition} value={c.competition}>
              {t.competition[c.competition]}
            </option>
          ))}
        </select>
      </label>
      {one && <CompetitionCareer career={one} playerId={player.id} />}
      <History
        key={one?.competition}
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
