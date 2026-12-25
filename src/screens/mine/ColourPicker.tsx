import type { CSSProperties } from 'react';
import { freeColours, type Colour, type MedalName } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { byHue } from '../../domain/colours';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { useTint } from '../../look/tint';
import { Medal } from '../../ui/Medal';
import styles from './ColourPicker.module.css';

interface Props {
  player: Player;
  medal: MedalName | null;
  chosen: string;
  onChoose: (colour: Colour) => void;
}

/** The colours nobody else has: the medal in each, over the line it draws in the charts. */
export function ColourPicker({ player, medal, chosen, onChoose }: Props) {
  const { t } = useI18n();
  const tint = useTint();
  const { players } = useLeague();
  const free = byHue(freeColours(players.filter((p) => p.id !== player.id).map((p) => p.color)));
  return (
    <ul className={styles.colours} aria-label={t.mine.chooseColour}>
      {free.map((colour) => (
        <li key={colour}>
          <button
            type="button"
            aria-pressed={colour === chosen}
            style={{ '--color': tint(colour) } as CSSProperties}
            onClick={() => onChoose(colour)}
          >
            <Medal player={{ ...player, medal, color: colour }} size={58} lazy />
            <i aria-hidden="true" />
            {t.colours[colour]}
          </button>
        </li>
      ))}
    </ul>
  );
}
