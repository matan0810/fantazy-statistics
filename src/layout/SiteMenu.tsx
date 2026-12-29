import { useEffect, useState, type ReactNode } from 'react';
import { forgetAccount, rememberRole, useWho } from '../admin/role';
import { readToken } from '../admin/token';
import { routeHash, type Route } from '../domain/routes';
import { playerById } from '../domain/stats';
import { useModal } from '../hooks/useModal';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { AdminIcon, PersonIcon, SettingsIcon, SignInIcon, SignOutIcon } from '../ui/icons';
import { Medal } from '../ui/Medal';
import { Counted } from './Counted';
import { MenuPerson } from './MenuPerson';
import styles from './SiteMenu.module.css';

/**
 * The end of the header: the competitions counted, and the person. A visitor finds the sign of
 * one, and whoever is signed in their own medal in the same place. It opens a menu of what is the
 * person's own: at its head who they are, or the way in, and signing out last and apart. What is about
 * the site itself is in the settings.
 */
export function SiteMenu() {
  const { t, name } = useI18n();
  const league = useLeague();
  const { signedIn, role, player: id } = useWho();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const modal = useModal(open, close);
  const player = id == null ? undefined : playerById(league, id);

  // Whoever signed in before their player was kept on the device: asked once, and kept.
  const unknown = signedIn && id === undefined;
  useEffect(() => {
    const token = readToken();
    if (!unknown || !token) return;
    void import('../admin/api')
      .then(({ askMe }) => askMe(token))
      .then(rememberRole)
      .catch(() => undefined);
  }, [unknown]);

  const page = (route: Route, icon: ReactNode, label: string) => (
    <a className={styles.page} href={routeHash(route)} onClick={close}>
      {icon}
      {label}
    </a>
  );
  // Signed out here at once, also when the server cannot be told.
  const signOut = () => {
    const token = readToken();
    forgetAccount();
    close();
    if (token)
      void import('../admin/api')
        .then(({ endSession }) => endSession(token))
        .catch(() => undefined);
  };
  return (
    <>
      <Counted />
      <span className={styles.rule} aria-hidden="true" />
      <Button
        variant="quiet"
        className={player ? styles.me : styles.visitor}
        aria-haspopup="dialog"
        aria-label={player ? `${name(player)}, ${t.menu}` : t.menu}
        title={t.menu}
        onClick={() => setOpen(true)}
      >
        {player ? (
          <>
            <span className={styles.name}>{name(player)}</span>
            <Medal player={player} size={42} />
          </>
        ) : (
          <PersonIcon />
        )}
      </Button>
      <dialog {...modal} className={styles.menu} aria-label={t.menu}>
        {signedIn ? (
          <MenuPerson player={player} onOpen={close} />
        ) : (
          <ButtonLink
            variant="primary"
            className={styles.signIn}
            href={routeHash({ name: 'my-medal' })}
            onClick={close}
          >
            <SignInIcon />
            {t.signIn}
          </ButtonLink>
        )}
        {page({ name: 'settings' }, <SettingsIcon />, t.settings.title)}
        {role === 'admin' && page({ name: 'admin' }, <AdminIcon />, t.admin.title)}
        {role === 'manager' &&
          page({ name: 'admin', edit: 'players' }, <AdminIcon />, t.admin.players)}
        {signedIn && (
          <button type="button" className={`${styles.page} ${styles.out}`} onClick={signOut}>
            <SignOutIcon />
            {t.settings.signOut}
          </button>
        )}
      </dialog>
    </>
  );
}
