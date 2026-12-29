import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Medal } from '../ui/Medal';
import styles from './PlayerChoice.module.css';

interface Props {
  label: string;
  /** Players who are not to be chosen. */
  without?: readonly number[] | undefined;
  chosen: number | null;
  onChoose: (id: number) => void;
}

/** The players by their medals, to choose one. */
export function PlayerChoice({ label, without = [], chosen, onChoose }: Props) {
  const { name } = useI18n();
  const players = useLeague().players.filter((p) => !without.includes(p.id));
  return (
    <ul className={styles.players} aria-label={label}>
      {players.map((player) => (
        <li key={player.id}>
          <button
            type="button"
            aria-pressed={player.id === chosen}
            onClick={() => onChoose(player.id)}
          >
            <Medal player={player} size={76} />
            {name(player)}
          </button>
        </li>
      ))}
    </ul>
  );
}
