import { useState } from 'react';
import { MAIN_COMPETITION, seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { HERO_TROPHIES, type HeroTrophy } from '../../domain/heroSpots';
import { champions } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { useLeague } from '../../league';
import { PeekLink } from '../../peek/PeekLink';
import { Go } from '../../ui/Go';
import styles from './Hero.module.css';
import { HeroTrophies } from './HeroTrophies';

/** The entrance: the trophies, the site's name, and who holds the trophy one points at. */
export function Hero() {
  const { t, name } = useI18n();
  const league = useLeague();
  const [picked, setPicked] = useState<HeroTrophy | null>(null);
  const seasons = Object.fromEntries(
    HERO_TROPHIES.flatMap((id) =>
      champions(league, id)
        .slice(0, 1)
        .map(({ season }) => [id, routeHash({ name: 'season', id: season.id })]),
    ),
  );
  const holder = champions(league, picked ?? MAIN_COMPETITION)[0];
  const { team = null, points = null } = holder?.champion.result ?? {};
  return (
    <section className={`${styles.hero} shine`}>
      <HeroTrophies picked={picked} onPick={setPicked} seasons={seasons} />
      <span className={`${styles.glint} glint`} aria-hidden="true" />
      <div className={styles.text}>
        <h1 className={styles.title}>{t.brand}</h1>
        <div className={styles.holding} aria-live="polite">
          {holder && (
            <PeekLink
              key={holder.season.id}
              className={styles.holder}
              data-tour="holder"
              href={routeHash({ name: 'season', id: holder.season.id })}
            >
              <span className={styles.season}>
                {t.reigning(
                  `${t.competition[holder.season.competition]} ${seasonLabel(holder.season.year, holder.season.competition)}`,
                )}
              </span>
              <span className={styles.name}>
                {name(holder.champion.player)} <Go />
              </span>
              <span className={styles.team}>
                {[team && isolate(team), points !== null && t.pointsValue(points)]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </PeekLink>
          )}
        </div>
      </div>
    </section>
  );
}
