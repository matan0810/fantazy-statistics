import { useEffect, useRef } from 'react';
import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import styles from '../Admin.module.css';

interface Props {
  act: 'disconnect' | 'delete';
  player: Player;
  onYes: () => void;
  onClose: () => void;
}

/** Before a player's account is disconnected, or a player who never played is deleted. */
export function AskPlayer({ act, player, onYes, onClose }: Props) {
  const { t, name } = useI18n();
  const cancel = useRef<HTMLButtonElement>(null);
  // After the dialog's own effect, which opens it with the focus on its first button.
  useEffect(() => cancel.current?.focus(), []);
  const forGood = act === 'delete';
  const text = forGood ? t.admin.removeText : t.admin.disconnectText;
  return (
    <Dialog open title={forGood ? t.admin.removePlayer : t.admin.disconnect} onClose={onClose}>
      <div className={styles.ask}>
        <p>{text(name(player))}</p>
        <div className={styles.actions}>
          <Button ref={cancel} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button
            variant={forGood ? 'danger' : 'primary'}
            onClick={() => {
              onYes();
              onClose();
            }}
          >
            {forGood ? t.admin.removeYes : t.admin.disconnectYes}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
