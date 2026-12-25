import { useState } from 'react';
import { isColour, type MedalName } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Medal } from '../../ui/Medal';
import { ColourPicker } from './ColourPicker';
import { MedalPicker } from './MedalPicker';
import styles from './LookPicker.module.css';

interface Props {
  player: Player;
  medal: MedalName | null;
  colour: string;
  onMedal: (medal: MedalName) => void;
  onColour: (colour: string) => void;
}

/** A player's medal as it will look, and the two galleries that make it: medal and colour. */
export function LookPicker({ player, medal, colour, onMedal, onColour }: Props) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'medal' | 'colour'>('medal');
  const chosen = [isColour(colour) && t.colours[colour], medal && t.medals[medal]];
  return (
    <section className={styles.look}>
      <div className={styles.preview}>
        <Medal player={{ ...player, medal, color: colour }} size={132} />
        <p>{chosen.filter(Boolean).join(' · ')}</p>
      </div>
      <div className={styles.tabs}>
        {(['medal', 'colour'] as const).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {t.mine[name]}
          </button>
        ))}
      </div>
      {tab === 'medal' ? (
        <MedalPicker player={{ ...player, color: colour }} chosen={medal} onChoose={onMedal} />
      ) : (
        <ColourPicker player={player} medal={medal} chosen={colour} onChoose={onColour} />
      )}
    </section>
  );
}
