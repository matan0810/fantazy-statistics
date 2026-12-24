import { useState } from 'react';
import type { Player } from '../../../shared/types';
import { routeHash } from '../../domain/routes';
import { shareText } from '../../export/download';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import styles from '../Admin.module.css';

interface Props {
  player: Player;
  code: string;
  onClose: () => void;
}

/** The personal link just made, to send. It is shown this once: the server keeps no copy. */
export function InviteLink({ player, code, onClose }: Props) {
  const { t, name } = useI18n();
  const [said, setSaid] = useState<string | null>(null);
  const link = new URL(
    routeHash({ name: 'join', id: player.id, code }),
    window.location.href,
  ).toString();
  const send = async () => {
    const end = await shareText(t.admin.inviteWords(name(player)), link);
    setSaid(end === 'copied' ? t.admin.copied : end === 'failed' ? t.admin.copyByHand : null);
  };
  return (
    <Dialog open title={t.admin.inviteFor(name(player))} onClose={onClose}>
      <div className={styles.ask}>
        <p>{t.admin.inviteText(name(player))}</p>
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
