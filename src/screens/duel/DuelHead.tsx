import type { CSSProperties } from 'react';
import type { Player } from '../../../shared/types';
import type { DuelSide } from '../../domain/duel';
import { useI18n } from '../../i18n/context';
import { useTint } from '../../look/tint';
import styles from './DuelHead.module.css';
import { PlayerPick } from './PlayerPick';

interface Props {
  players: [Player, Player];
  sides: [DuelSide, DuelSide];
  onPick: (who: 0 | 1, id: number) => void;
}

/** The two medals facing each other, the score between them and a rule split by it. */
export function DuelHead({ players: [a, b], sides, onPick }: Props) {
  const { t, name } = useI18n();
  const tint = useTint();
  const [wins, losses] = [sides[0].wins, sides[1].wins];
  const total = wins + losses;
  const colours = {
    '--a': tint(a.color),
    '--b': tint(b.color),
    '--share': total ? wins / total : 0.5,
  } as CSSProperties;
  return (
    <header className={styles.head} style={colours}>
      <h1 className="visually-hidden">{t.duelOpen(name(a), name(b))}</h1>
      <PlayerPick player={a} label={t.duelPick(1)} onPick={(id) => onPick(0, id)} />
      <div className={styles.middle}>
        <p className={`${styles.score} num`}>
          <span data-ahead={wins > losses ? '' : undefined}>{wins}</span>
          <span className={styles.dash}>-</span>
          <span data-ahead={losses > wins ? '' : undefined}>{losses}</span>
        </p>
        <p className={styles.label}>{t.duelScore}</p>
      </div>
      <PlayerPick player={b} label={t.duelPick(2)} onPick={(id) => onPick(1, id)} />
      <span className={styles.bar} aria-hidden="true" />
    </header>
  );
}
