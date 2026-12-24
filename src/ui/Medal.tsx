import type { CSSProperties } from 'react';
import type { Player } from '../../shared/types';
import { useI18n } from '../i18n/context';
import { useTint } from '../look/tint';
import { enamel, medalOf } from './enamel';
import styles from './Badges.module.css';

interface Props {
  player: Player;
  size?: number;
  /** For the gallery: most of its medals are far down the page. */
  lazy?: boolean;
}

/** The player's medal in enamel of their colour; their initial in a ring while they have none. */
export function Medal({ player, size = 44, lazy = false }: Props) {
  const { name } = useI18n();
  const tint = useTint();
  const src = medalOf(player);
  const vars = {
    '--size': `${size}px`,
    '--color': tint(player.color),
    '--enamel': enamel(player.color),
  } as CSSProperties;
  return src ? (
    <img
      className={styles.medal}
      style={vars}
      src={src}
      width={size}
      height={size}
      alt=""
      decoding="async"
      loading={lazy ? 'lazy' : undefined}
    />
  ) : (
    <span className={styles.initial} style={vars} aria-hidden="true">
      {name(player).charAt(0)}
    </span>
  );
}
