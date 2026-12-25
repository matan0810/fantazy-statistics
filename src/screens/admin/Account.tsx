import { useState } from 'react';
import type { Me } from '../../../shared/account';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Medal } from '../../ui/Medal';
import { DeleteAccount } from './DeleteAccount';
import { SignOut } from './SignOut';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  me: Me;
  onLeave: () => void;
}

/** Everything about the account itself, so that no other page carries it. */
export function Account({ token, me, onLeave }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const [gone, setGone] = useState(false);
  const player = me.player === null ? undefined : playerById(league, me.player);
  const role = me.admin ? t.admin.isAdmin : me.manager && t.admin.isManager;
  if (gone)
    return (
      <>
        <h1 className={styles.title}>{t.admin.account}</h1>
        <p role="status">{t.admin.accountDeleted}</p>
      </>
    );
  return (
    <>
      <h1 className={styles.title}>{t.admin.account}</h1>
      <div className={styles.wearer}>
        {player && <Medal player={player} size={72} />}
        <div>
          <h2>{player ? name(player) : t.admin.noPlayer}</h2>
          {role && <p>{role}</p>}
        </div>
      </div>
      {me.admin && (
        <p className={styles.hint}>
          {t.admin.yourCode} <bdi dir="ltr">{me.code}</bdi>
        </p>
      )}
      <p>
        <SignOut token={token} onLeave={onLeave} />
      </p>
      <section className={styles.block}>
        <h2>{t.privacy.title}</h2>
        <p>
          <a className={styles.link} href={routeHash({ name: 'privacy' })}>
            {t.privacyShort}
          </a>
        </p>
        <p>
          <DeleteAccount token={token} onGone={() => setGone(true)} />
        </p>
      </section>
    </>
  );
}
