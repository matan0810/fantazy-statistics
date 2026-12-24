import { MEDALS, type MedalName } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Medal } from '../../ui/Medal';
import styles from './MedalPicker.module.css';

interface Props {
  /** Whose medal: it is shown in their colour, and their own is among those to choose from. */
  player: Player;
  chosen: MedalName | null;
  onChoose: (medal: MedalName) => void;
}

/** The medals nobody else wears, to choose one. */
export function MedalPicker({ player, chosen, onChoose }: Props) {
  const { t } = useI18n();
  const { players } = useLeague();
  const free = MEDALS.filter((m) => !players.some((p) => p.medal === m && p.id !== player.id));
  return (
    <ul className={styles.medals} aria-label={t.mine.choose}>
      {free.map((medal) => (
        <li key={medal}>
          <button type="button" aria-pressed={medal === chosen} onClick={() => onChoose(medal)}>
            <Medal player={{ ...player, medal }} size={68} lazy />
            {t.medals[medal]}
          </button>
        </li>
      ))}
    </ul>
  );
}
