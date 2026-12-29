import { useEffect, useState } from 'react';
import { joinPlayer, openGroup } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ButtonLink } from '../../ui/ButtonLink';
import { Problem } from '../admin/Problem';
import { PickMe } from './PickMe';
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
  const [error, setError] = useState<unknown>(null);
  const mine = routeHash({ name: 'my-medal' });
  const already = me === null ? undefined : playerById(league, me);
  const here = { 404: t.mine.groupSpent, 409: t.mine.justTaken };

  useEffect(() => {
    if (me === null) openGroup(token, code).then(setMembers, setError);
  }, [token, code, me]);

  const join = async (id: number) => {
    try {
      await joinPlayer(token, id, code, true);
    } catch (reason) {
      // Someone may have been quicker: whoever is taken by now is not offered again.
      await openGroup(token, code).then(setMembers, () => undefined);
      throw reason;
    }
    goTo(mine);
    onJoined();
  };

  if (already)
    return (
      <div className={styles.gate}>
        <h1 className={styles.title}>{t.mine.hello(name(already))}</h1>
        <p>{t.mine.youAreIn}</p>
        <ButtonLink href={mine}>{t.mine.title}</ButtonLink>
      </div>
    );
  if (error !== null) return <Problem error={error} here={here} />;
  if (!members) return <p role="status">{t.loading}</p>;
  return <PickMe hint={t.mine.groupChoose} without={members} here={here} join={join} />;
}
