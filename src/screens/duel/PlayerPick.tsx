import { useState } from 'react';
import type { Player } from '../../../shared/types';
import { PlayerChoice } from '../../components/PlayerChoice';
import { useI18n } from '../../i18n/context';
import { Dialog } from '../../ui/Dialog';
import { DownIcon } from '../../ui/icons';
import { Medal } from '../../ui/Medal';
import styles from './PlayerPick.module.css';

interface Props {
  player: Player;
  label: string;
  onPick: (id: number) => void;
}

/** A player's medal and name; pressing them opens everyone's medals, to choose another. */
export function PlayerPick({ player, label, onPick }: Props) {
  const { name } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`${styles.pick} shine`}
        aria-haspopup="dialog"
        aria-label={`${label}: ${name(player)}`}
        onClick={() => setOpen(true)}
      >
        <span className={`${styles.medal} metal`}>
          <Medal player={player} size={150} />
        </span>
        <span className={styles.name}>
          {name(player)}
          <DownIcon />
        </span>
      </button>
      <Dialog open={open} title={label} onClose={() => setOpen(false)}>
        <div className={styles.choice}>
          <PlayerChoice
            label={label}
            chosen={player.id}
            onChoose={(id) => {
              setOpen(false);
              onPick(id);
            }}
          />
        </div>
      </Dialog>
    </>
  );
}
