import { useState } from 'react';
import type { MedalName } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { giveMedal } from '../../admin/api';
import { useI18n } from '../../i18n/context';
import { leagueStore } from '../../league';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { MedalPicker } from '../mine/MedalPicker';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  player: Player;
  onClose: () => void;
}

/** A medal for a player who does not sign in. */
export function GiveMedal({ token, player, onClose }: Props) {
  const { t, name } = useI18n();
  const [chosen, setChosen] = useState<MedalName | null>(player.medal);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const give = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      const saved = await giveMedal(token, player.id, chosen);
      await leagueStore.reach(saved.revision);
      onClose();
    } catch (error) {
      setProblem(errorText(t, error, { 409: t.mine.taken }));
      await leagueStore.refresh();
      setBusy(false);
    }
  };
  return (
    <Dialog open title={t.admin.medalOf(name(player))} onClose={onClose}>
      <div className={styles.ask}>
        <MedalPicker player={player} chosen={chosen} onChoose={setChosen} />
        <div className={styles.dialogBar}>
          {problem && <p role="alert">{problem}</p>}
          <Button
            variant="primary"
            disabled={busy || !chosen || chosen === player.medal}
            onClick={() => void give()}
          >
            {t.mine.wear}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
