import type { Player } from '../../shared/types';
import { useTint } from '../look/tint';
import styles from './Badges.module.css';
import { cssVars } from './cssVars';

/** A small disc in the player's colour, beside their name. */
export function PlayerDot({ player }: { player: Player }) {
  const tint = useTint();
  return (
    <span
      className={styles.dot}
      style={cssVars({ '--color': tint(player.color) })}
      aria-hidden="true"
    />
  );
}
