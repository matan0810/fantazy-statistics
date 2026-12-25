import type { CSSProperties } from 'react';
import type { CompetitionId } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { HERO_TROPHIES, useArt, type HeroTrophy } from '../../ui/art';
import styles from './HeroTrophies.module.css';

interface Props {
  picked: HeroTrophy | null;
  onPick: (competition: HeroTrophy | null) => void;
  /** Only the trophies somebody holds can be pressed. */
  held: ReadonlySet<CompetitionId>;
}

/**
 * The picture of the trophies, each of which can be pressed: it stays lit and the others step
 * back. A light passes over them as the page opens, which says that they are not only a picture.
 */
export function HeroTrophies({ picked, onPick, held }: Props) {
  const { t } = useI18n();
  const { hero } = useArt();
  const masks = Object.fromEntries(
    HERO_TROPHIES.flatMap((id) => [
      [`--${id}-wide`, `url("${hero.mask[id].wide}")`],
      [`--${id}-phone`, `url("${hero.mask[id].phone}")`],
    ]),
  ) as CSSProperties;
  const picture = (props: { className?: string | undefined; first?: boolean }) => (
    <picture>
      <source media="(max-width: 800px)" srcSet={hero.phone} width={1000} height={960} />
      <img
        className={props.className}
        src={hero.wide}
        width={1600}
        height={900}
        alt=""
        fetchPriority={props.first ? 'high' : 'auto'}
      />
    </picture>
  );
  return (
    <div className={styles.scene} style={masks} data-picked={picked ?? undefined}>
      <div className={styles.frame}>
        {picture({ className: styles.all, first: true })}
        <div className={styles.lit}>{picked && picture({})}</div>
        <span className={styles.sweep} aria-hidden="true" />
        <div role="group" aria-label={t.heroTrophies}>
          {HERO_TROPHIES.filter((id) => held.has(id)).map((id) => (
            <button
              key={id}
              type="button"
              className={`${styles.trophy} shine`}
              data-trophy={id}
              aria-pressed={picked === id}
              aria-label={t.competition[id]}
              onClick={() => onPick(picked === id ? null : id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
