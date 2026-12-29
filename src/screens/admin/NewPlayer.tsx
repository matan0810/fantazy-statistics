import { useState } from 'react';
import { nextColour, type MedalName } from '../../../shared/medals';
import { cleanText, LIMITS } from '../../../shared/seasonDoc';
import { addPlayer } from '../../admin/api';
import { useSending } from '../../hooks/useSending';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { MedalPicker } from '../mine/MedalPicker';
import { Problem } from './Problem';
import styles from '../Admin.module.css';

/** A new player: a name in both languages and a medal. Their colour is the next one free. */
export function NewPlayer({ token, onClose }: { token: string; onClose: () => void }) {
  const { t } = useI18n();
  const { players } = useLeague();
  const [he, setHe] = useState('');
  const [en, setEn] = useState('');
  const [medal, setMedal] = useState<MedalName | null>(null);
  const { busy, error, send } = useSending();
  const player = { id: 0, name: { he, en }, color: nextColour(players.map((p) => p.color)), medal };
  const names = { he: cleanText(he), en: cleanText(en) };
  const add = () => {
    if (medal)
      void send(() => leagueStore.follow(addPlayer(token, { ...names, medal })).then(onClose));
  };
  return (
    <Dialog open title={t.admin.newPlayer} onClose={onClose}>
      <div className={styles.ask}>
        <div className={styles.names}>
          <label className={styles.field}>
            <span>{t.admin.nameHe}</span>
            <input
              dir="rtl"
              value={he}
              maxLength={LIMITS.player}
              onChange={(e) => setHe(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span>{t.admin.nameEn}</span>
            <input
              dir="ltr"
              value={en}
              maxLength={LIMITS.player}
              onChange={(e) => setEn(e.target.value)}
            />
          </label>
        </div>
        <MedalPicker player={player} chosen={medal} onChoose={setMedal} />
        <div className={styles.dialogBar}>
          <Problem error={error} here={{ 409: t.admin.playerTaken }} />
          <Button
            variant="primary"
            disabled={busy || !medal || !names.he || !names.en}
            onClick={add}
          >
            {t.admin.addPlayer}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
