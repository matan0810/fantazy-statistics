import { useState } from 'react';
import { joinPlayer } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button, ButtonLink } from '../../ui/Button';
import { Medal } from '../../ui/Medal';
import { errorText } from '../admin/errorText';
import styles from '../Admin.module.css';

interface Props {
  id: number;
  code: string;
  token: string;
  /** The player this account is already, if any. */
  me: number | null;
  /** The account is a player now: asks the server for it anew. */
  onJoined: () => void;
}

/**
 * A personal link: says whom it is for, and connects them once they say it is them. It is
 * never spent by opening it alone, so whoever sends it can look at it first.
 */
export function Join({ id, code, token, me, onJoined }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const player = playerById(league, id);
  const already = me === null ? undefined : playerById(league, me);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!player) return null;
  const mine = routeHash({ name: 'my-medal' });
  const join = async () => {
    setBusy(true);
    try {
      await joinPlayer(token, id, code);
      goTo(mine);
      onJoined();
    } catch (error) {
      setProblem(errorText(t, error, { 404: t.mine.spent, 409: t.mine.spent }));
      setBusy(false);
    }
  };
  return (
    <div className={styles.gate}>
      <Medal player={player} size={132} />
      <h1 className={styles.title}>{t.mine.hello(name(player))}</h1>
      {already ? (
        <>
          <p>{t.mine.already(name(already))}</p>
          <ButtonLink href={mine}>{t.mine.title}</ButtonLink>
        </>
      ) : (
        <>
          <p>{t.mine.joinText}</p>
          {problem && <p role="alert">{problem}</p>}
          <Button variant="primary" disabled={busy} onClick={() => void join()}>
            {t.mine.isMe(name(player))}
          </Button>
        </>
      )}
    </div>
  );
}
