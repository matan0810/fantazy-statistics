import type { MedalName } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { ColourPicker } from './ColourPicker';
import { MedalPicker } from './MedalPicker';
import styles from './ColourPicker.module.css';

interface Props {
  player: Player;
  medal: MedalName | null;
  colour: string;
  onMedal: (medal: MedalName) => void;
  onColour: (colour: string) => void;
}

/** A player's colour, and their medal in that colour. */
export function LookPicker({ player, medal, colour, onMedal, onColour }: Props) {
  const { t } = useI18n();
  return (
    <>
      <ColourPicker player={player} chosen={colour} onChoose={onColour} />
      <section>
        <h2 className={styles.title}>
          {t.mine.medal} {medal && <small>{t.medals[medal]}</small>}
        </h2>
        <MedalPicker player={{ ...player, color: colour }} chosen={medal} onChoose={onMedal} />
      </section>
    </>
  );
}
