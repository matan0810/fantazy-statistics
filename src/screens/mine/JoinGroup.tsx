import { useEffect, useState } from 'react';
import { joinPlayer, openGroup } from '../../admin/api';
import { PlayerChoice } from '../../components/PlayerChoice';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button, ButtonLink } from '../../ui/Button';
import { errorText } from '../admin/errorText';
import styles from '../Admin.module.css';

interface Props {
  code: string;
  token: string;
  /** The player this account is already, if any. */
  me: number | null;
  onJoined: () => void;
}

/** The group's link: each person says which player they are, of those nobody is yet. */
export function JoinGroup({ code, token, me, onJoined }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const [members, setMembers] = useState<number[] | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [problem, setProblem] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const mine = routeHash({ name: 'my-medal' });
  const already = me === null ? undefined : playerById(league, me);

  useEffect(() => {
    if (me === null) openGroup(token, code).then(setMembers, setProblem);
  }, [token, code, me]);

  const join = async (id: number) => {
    setBusy(true);
    setProblem(null);
    try {
      await joinPlayer(token, id, code, true);
      goTo(mine);
      onJoined();
    } catch (error) {
      setProblem(error);
      setChosen(null);
      setBusy(false);
      await openGroup(token, code).then(setMembers, () => undefined);
    }
  };

  const said =
    problem !== null && errorText(t, problem, { 404: t.mine.groupSpent, 409: t.mine.justTaken });
  if (already)
    return (
      <div className={styles.gate}>
        <h1 className={styles.title}>{t.mine.hello(name(already))}</h1>
        <p>{t.mine.youAreIn}</p>
        <ButtonLink href={mine}>{t.mine.title}</ButtonLink>
      </div>
    );
  if (!members) return said ? <p role="alert">{said}</p> : <p role="status">{t.loading}</p>;
  const player = chosen === null ? undefined : playerById(league, chosen);
  return (
    <>
      <h1 className={styles.title}>{t.mine.whoAmI}</h1>
      <p className={styles.hint}>{t.mine.groupChoose}</p>
      {said && <p role="alert">{said}</p>}
      <PlayerChoice
        label={t.mine.whoAmI}
        without={members}
        chosen={chosen}
        onChoose={(id) => {
          setProblem(null);
          setChosen(id);
        }}
      />
      {player && (
        <div className={styles.bar}>
          <Button variant="primary" disabled={busy} onClick={() => void join(player.id)}>
            {t.mine.isMe(name(player))}
          </Button>
        </div>
      )}
    </>
  );
}
