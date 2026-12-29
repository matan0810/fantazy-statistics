import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Ask } from './Ask';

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
    <Ask
      title={title}
      yes={yes}
      danger={act === 'delete'}
      onYes={() => {
        onYes();
        onClose();
      }}
      onClose={onClose}
    >
      <p>{text}</p>
    </Ask>
  );
}
