import { useState } from 'react';
import type { Player } from '../../../shared/types';
import { routeHash } from '../../domain/routes';
import { shareText } from '../../export/download';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import styles from '../Admin.module.css';

interface Props {
  /** Whom a personal link is for; the group's link is for everyone. */
  player: Player | null;
  code: string;
  onClose: () => void;
}

/** The link just made, to send. It is shown this once: the server keeps no copy. */
export function SendLink({ player, code, onClose }: Props) {
  const { t, name } = useI18n();
  const [said, setSaid] = useState<string | null>(null);
  const words = player
    ? {
        title: t.admin.inviteFor(name(player)),
        text: t.admin.inviteText(name(player)),
        message: t.admin.inviteWords(name(player)),
      }
    : { title: t.admin.group, text: t.admin.groupText, message: t.admin.groupWords };
  const route = player
    ? ({ name: 'join', id: player.id, code } as const)
    : ({ name: 'join-group', code } as const);
  const link = new URL(routeHash(route), window.location.href).toString();
  const send = async () => {
    const end = await shareText(words.message, link);
    setSaid(end === 'copied' ? t.admin.copied : end === 'failed' ? t.admin.copyByHand : null);
  };
  return (
    <Dialog open title={words.title} onClose={onClose}>
      <div className={styles.ask}>
        <p>{words.text}</p>
        <p className={styles.address} dir="ltr">
          {link}
        </p>
        <Button variant="primary" onClick={() => void send()}>
          {t.admin.send}
        </Button>
        {said && <p role="status">{said}</p>}
      </div>
    </Dialog>
  );
}
