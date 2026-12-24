import { useState } from 'react';
import { invitePlayer, joinPlayer } from '../../admin/api';
import { PlayerChoice } from '../../components/PlayerChoice';
import { playerById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { errorText } from '../admin/errorText';
import styles from '../Admin.module.css';

/** The admin says which player they are, with no link to send to themselves. */
export function WhoAmI({ token, onJoined }: { token: string; onJoined: () => void }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const [chosen, setChosen] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const player = chosen === null ? undefined : playerById(league, chosen);
  const join = async (id: number) => {
    setBusy(true);
    try {
      await joinPlayer(token, id, await invitePlayer(token, id));
      onJoined();
    } catch (error) {
      setProblem(errorText(t, error, { 409: t.mine.playerTaken }));
      setBusy(false);
    }
  };
  return (
    <>
      <h1 className={styles.title}>{t.mine.whoAmI}</h1>
      <p className={styles.hint}>{t.mine.whoAmIText}</p>
      <PlayerChoice
        label={t.mine.whoAmI}
        chosen={chosen}
        onChoose={(id) => {
          setProblem(null);
          setChosen(id);
        }}
      />
      {player && (
        <div className={styles.bar}>
          {problem && <p role="alert">{problem}</p>}
          <Button variant="primary" disabled={busy} onClick={() => void join(player.id)}>
            {t.mine.isMe(name(player))}
          </Button>
        </div>
      )}
    </>
  );
}
