import type { CSSProperties } from 'react';
import { freeColours, isColour, type Colour } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { useTint } from '../../look/tint';
import styles from './ColourPicker.module.css';

interface Props {
  player: Player;
  chosen: string;
  onChoose: (colour: Colour) => void;
}

/** The colours nobody else has, as they are drawn on the page now, to choose one. */
export function ColourPicker({ player, chosen, onChoose }: Props) {
  const { t } = useI18n();
  const tint = useTint();
  const { players } = useLeague();
  const free = freeColours(players.filter((p) => p.id !== player.id).map((p) => p.color));
  return (
    <section>
      <h2 className={styles.title}>
        {t.mine.colour} {isColour(chosen) && <small>{t.colours[chosen]}</small>}
      </h2>
      <ul className={styles.colours} aria-label={t.mine.chooseColour}>
        {free.map((colour) => (
          <li key={colour}>
            <button
              type="button"
              aria-pressed={colour === chosen}
              aria-label={t.colours[colour]}
              title={t.colours[colour]}
              style={{ '--color': tint(colour) } as CSSProperties}
              onClick={() => onChoose(colour)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
