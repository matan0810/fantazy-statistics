import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import styles from '../Admin.module.css';

interface Props {
  player: Player;
  onName: () => void;
  onClose: () => void;
}

/** Before a player is named a manager: what they will be able to do, and what not. */
export function NameManager({ player, onName, onClose }: Props) {
  const { t, name } = useI18n();
  return (
    <Dialog open title={t.admin.nameManager} onClose={onClose}>
      <div className={styles.ask}>
        <p>{t.admin.managerText(name(player))}</p>
        <Button
          variant="primary"
          onClick={() => {
            onName();
            onClose();
          }}
        >
          {t.admin.nameManagerYes(name(player))}
        </Button>
      </div>
    </Dialog>
  );
}
