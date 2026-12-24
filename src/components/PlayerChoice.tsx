import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Medal } from '../ui/Medal';
import styles from './PlayerChoice.module.css';

interface Props {
  label: string;
  chosen: number | null;
  onChoose: (id: number) => void;
}

/** Every player by their medal, to choose one. */
export function PlayerChoice({ label, chosen, onChoose }: Props) {
  const { name } = useI18n();
  const { players } = useLeague();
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
