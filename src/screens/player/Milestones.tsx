import type { Player } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { useMilestones } from '../../hooks/useMilestones';
import { useI18n } from '../../i18n/context';
import { milestoneName } from '../../i18n/milestoneName';
import { Row, Rows } from '../../ui/Row';
import styles from './TrophyCase.module.css';

/** What there is to be proud of besides the podium, a line to a season, the latest first. */
export function Milestones({ player }: { player: Player }) {
  const { t } = useI18n();
  const seasons = [...useMilestones(player.id).values()].reverse();
  if (!seasons.length) return null;
  return (
    <section>
      <h2 className={styles.heading}>{t.milestones}</h2>
      <Rows>
        {seasons.map((marks) => {
          const season = marks[0]?.placing.season;
          if (!season) return null;
          const jump = marks.find((m) => m.kind === 'jump');
          return (
            <Row
              key={season.id}
              href={routeHash({ name: 'season', id: season.id })}
              peek
              title={marks.map((m) => milestoneName(m, t)).join(' · ')}
              sub={[
                `${t.competition[season.competition]} ${seasonLabel(season.year, season.competition)}`,
                jump && t.jumpValue(jump.from, jump.to),
              ]
                .filter((part) => part !== undefined)
                .join(' · ')}
              value={jump && <bdi dir="ltr">{`+${jump.value}%`}</bdi>}
            />
          );
        })}
      </Rows>
    </section>
  );
}
