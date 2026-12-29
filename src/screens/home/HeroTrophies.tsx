import { HERO_TROPHIES, type HeroTrophy as Id } from '../../domain/heroSpots';
import { useI18n } from '../../i18n/context';
import { useArt } from '../../ui/art';
import styles from './HeroTrophies.module.css';
import { HeroTrophy } from './HeroTrophy';
import { cssVars } from '../../ui/cssVars';

interface Props {
  picked: Id | null;
  onPick: (id: Id) => void;
  /** Where each leads. Only a trophy somebody holds answers. */
  seasons: Partial<Record<Id, string>>;
}

/**
 * The picture of the trophies, each of which turns. A light passes over them as the page opens,
 * which says that they are not only a picture.
 */
export function HeroTrophies({ picked, onPick, seasons }: Props) {
  const { t } = useI18n();
  const { hero } = useArt();
  const masks = cssVars(
    Object.fromEntries(
      HERO_TROPHIES.flatMap((id) => [
        [`--${id}-wide`, `url("${hero.mask[id].wide}")`],
        [`--${id}-phone`, `url("${hero.mask[id].phone}")`],
      ]),
    ),
  );
  return (
    <div className={styles.scene} style={masks}>
      <div className={styles.frame}>
        <picture>
          <source media="(max-width: 800px)" srcSet={hero.phone} width={1000} height={960} />
          <img src={hero.wide} width={1600} height={900} alt="" fetchPriority="high" />
        </picture>
        <div role="group" aria-label={t.heroTrophies}>
          {HERO_TROPHIES.map((id) => {
            const href = seasons[id];
            return (
              href && (
                <HeroTrophy key={id} id={id} href={href} picked={picked === id} onPick={onPick} />
              )
            );
          })}
        </div>
        <span className={styles.sweep} aria-hidden="true" />
      </div>
    </div>
  );
}
