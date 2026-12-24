import type { CSSProperties } from 'react';
import type { Player } from '../../shared/types';
import { useI18n } from '../i18n/context';
import { medalOf } from './art';
import { useTint } from '../look/tint';
import styles from './Badges.module.css';

/** The player's enamel medal; their initial in a ring until a new player has one drawn. */
export function Medal({ player, size = 44 }: { player: Player; size?: number }) {
  const { name } = useI18n();
  const tint = useTint();
  const src = medalOf(player.id);
  const vars = { '--size': `${size}px`, '--color': tint(player.color) } as CSSProperties;
  return src ? (
    <img
      className={styles.medal}
      style={vars}
      src={src}
      width={size}
      height={size}
      alt=""
      decoding="async"
    />
  ) : (
    <span className={styles.initial} style={vars} aria-hidden="true">
      {name(player).charAt(0)}
    </span>
  );
}
