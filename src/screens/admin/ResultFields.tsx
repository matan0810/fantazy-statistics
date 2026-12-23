import { LIMITS } from '../../../shared/seasonDoc';
import type { Player } from '../../../shared/types';
import { played, type DraftRow } from '../../admin/draft';
import { useI18n } from '../../i18n/context';
import { Medal } from '../../ui/Medal';
import styles from './ResultFields.module.css';

interface Props {
  player: Player;
  row: DraftRow;
  pointsLost: boolean;
  onChange: (row: DraftRow) => void;
}

/** One player's result: the points first, since the place follows from them. */
export function ResultFields({ player, row, pointsLost, onChange }: Props) {
  const { t, name } = useI18n();
  const who = name(player);
  const box = (field: 'points' | 'rank' | 'team' | 'coach', label: string) => {
    const number = field === 'points' || field === 'rank';
    return (
      <input
        className={styles[field]}
        aria-label={`${label}, ${who}`}
        placeholder={label}
        dir={number ? undefined : 'auto'}
        inputMode={number ? 'numeric' : undefined}
        maxLength={number ? 6 : LIMITS.text}
        value={row[field]}
        onChange={(e) => onChange({ ...row, [field]: e.target.value })}
      />
    );
  };
  return (
    <li className={styles.row} data-played={played(row) ? '' : undefined}>
      <span className={styles.who}>
        <Medal player={player} size={40} />
        {who}
      </span>
      {!pointsLost && box('points', t.points)}
      {box('rank', t.rank)}
      {box('team', t.team)}
      {box('coach', t.coach)}
    </li>
  );
}
