import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { champions } from '../../domain/stats';
import { useLeague } from '../../league';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { useArt } from '../../ui/art';
import { Go } from '../../ui/Go';
import styles from './Hero.module.css';

/** The entrance: the trophies, the site's name and who holds the Champions League. */
export function Hero() {
  const { t, name } = useI18n();
  const { hero } = useArt();
  const league = useLeague();
  const holder = champions(league, 'ucl')[0];
  const { team = null, points = null } = holder?.champion.result ?? {};
  return (
    <section className={`${styles.hero} shine`}>
      <picture>
        <source media="(max-width: 800px)" srcSet={hero.phone} width={1000} height={960} />
        <img
          className={styles.picture}
          src={hero.wide}
          width={1600}
          height={900}
          alt=""
          fetchPriority="high"
        />
      </picture>
      <span className={`${styles.glint} glint`} aria-hidden="true" />
      <div className={styles.text}>
        <h1 className={styles.title}>{t.brand}</h1>
        <p className={styles.lead}>{t.tagline}</p>
        {holder && (
          <a className={styles.holder} href={routeHash({ name: 'season', id: holder.season.id })}>
            <span className={styles.season}>
              {t.reigning(
                `${t.competition.ucl} ${seasonLabel(holder.season.year, holder.season.competition)}`,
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
          </a>
        )}
      </div>
    </section>
  );
}
