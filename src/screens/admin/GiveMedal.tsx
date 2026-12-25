import type { Player } from '../../../shared/types';
import { giveMedal } from '../../admin/api';
import { useLookChoice } from '../../hooks/useLookChoice';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { LookPicker } from '../mine/LookPicker';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  player: Player;
  onClose: () => void;
}

/** A medal and a colour for a player who does not sign in. */
export function GiveMedal({ token, player, onClose }: Props) {
  const { t, name } = useI18n();
  const { picker, problem, busy, changed, send } = useLookChoice(
    player,
    (medal, colour) => giveMedal(token, player.id, medal, colour),
    (error) => errorText(t, error, { 409: t.mine.taken }),
    onClose,
  );
  return (
    <Dialog open title={t.admin.medalOf(name(player))} onClose={onClose}>
      <div className={styles.ask}>
        <LookPicker {...picker} />
        <div className={styles.dialogBar}>
          {problem && <p role="alert">{problem}</p>}
          <Button variant="primary" disabled={busy || !changed} onClick={send}>
            {t.mine.wear}
          </Button>
          <Button onClick={onClose}>{t.cancel}</Button>
        </div>
      </div>
    </Dialog>
  );
}
