import { useState } from 'react';
import { PlayerChoice } from '../../components/PlayerChoice';
import { playerById } from '../../domain/stats';
import { useSending } from '../../hooks/useSending';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Problem } from '../admin/Problem';
import styles from '../Admin.module.css';

interface Props {
  hint: string;
  /** Players somebody is already. */
  without?: readonly number[];
  /** What a refusal means here, by its status. */
  here: Partial<Record<number, string>>;
  /** Makes the account this player. A failure of it is said here, and one chooses again. */
  join: (player: number) => Promise<unknown>;
}

/** Someone signed in says which player they are. */
export function PickMe({ hint, without, here, join }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const [chosen, setChosen] = useState<number | null>(null);
  const { busy, error, clear, send } = useSending();
  const player = chosen === null ? undefined : playerById(league, chosen);
  const isMe = async (id: number) => {
    if (!(await send(() => join(id)))) setChosen(null);
  };
  return (
    <>
      <h1 className={styles.title}>{t.mine.whoAmI}</h1>
      <p className={styles.hint}>{hint}</p>
      <Problem error={error} here={here} />
      <PlayerChoice
        label={t.mine.whoAmI}
        without={without}
        chosen={chosen}
        onChoose={(id) => {
          clear();
          setChosen(id);
        }}
      />
      {player && (
        <div className={styles.bar}>
          <Button variant="primary" disabled={busy} onClick={() => void isMe(player.id)}>
            {t.mine.isMe(name(player))}
          </Button>
        </div>
      )}
    </>
  );
}
