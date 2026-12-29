import { useEffect, useRef } from 'react';
import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import styles from '../Admin.module.css';

export type PlayerAct = 'manager' | 'disconnect' | 'delete';

interface Props {
  act: PlayerAct;
  player: Player;
  onYes: () => void;
  onClose: () => void;
}

/** Before a player is named a manager, is disconnected, or is deleted, having never played. */
export function AskPlayer({ act, player, onYes, onClose }: Props) {
  const { t, name } = useI18n();
  const cancel = useRef<HTMLButtonElement>(null);
  // After the dialog's own effect, which opens it with the focus on its first button.
  useEffect(() => cancel.current?.focus(), []);
  const who = name(player);
  const { title, text, yes } = {
    manager: {
      title: t.admin.nameManager,
      text: t.admin.managerText(who),
      yes: t.admin.nameManagerYes(who),
    },
    disconnect: {
      title: t.admin.disconnect,
      text: t.admin.disconnectText(who),
      yes: t.admin.disconnectYes,
    },
    delete: {
      title: t.admin.removePlayer,
      text: t.admin.removeText(who),
      yes: t.admin.removeYes,
    },
  }[act];
  return (
    <Dialog open title={title} onClose={onClose}>
      <div className={styles.ask}>
        <p>{text}</p>
        <div className={styles.actions}>
          <Button ref={cancel} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button
            variant={act === 'delete' ? 'danger' : 'primary'}
            onClick={() => {
              onYes();
              onClose();
            }}
          >
            {yes}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
