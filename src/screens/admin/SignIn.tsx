import { useState } from 'react';
import type { Player } from '../../../shared/types';
import { ADMIN, beginSignIn } from '../../admin/account';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Medal } from '../../ui/Medal';
import { PrivacyLink } from '../../ui/PrivacyLink';
import styles from '../Admin.module.css';

interface Props {
  /** The page to come back to: the admin's, or one of a player's own. */
  back: string;
  /** Whom the personal link that was opened is for. */
  player?: Player;
  /** The group's link was opened. */
  group?: boolean;
  problem?: string;
}

/** The one sign-in of the site, for admins and players. Visitors have nothing to sign in for. */
export function SignIn({ back, player, group = false, problem }: Props) {
  const { t, name } = useI18n();
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const go = () => {
    setLeaving(true);
    beginSignIn(back).catch(() => {
      setLeaving(false);
      setFailed(true);
    });
  };
  const isAdmin = back.startsWith(ADMIN);
  const title = group ? t.mine.groupTitle : isAdmin ? t.admin.title : t.mine.title;
  const text = group ? t.mine.groupSignIn : isAdmin ? t.admin.signInText : t.mine.signInText;
  const message = failed ? t.admin.signInErrors.failed : problem;
  return (
    <div className={styles.gate}>
      {player && <Medal player={player} size={132} />}
      <h1 className={styles.title}>{player ? t.mine.hello(name(player)) : title}</h1>
      <p>{text}</p>
      {message && <p role="alert">{message}</p>}
      <Button variant="primary" onClick={go} disabled={leaving}>
        {t.admin.signIn}
      </Button>
      <PrivacyLink className={styles.link} />
    </div>
  );
}
