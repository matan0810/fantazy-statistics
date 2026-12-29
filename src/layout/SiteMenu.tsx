import { useEffect, useRef, useState } from 'react';
import { forgetRole, rememberRole, useWho } from '../admin/role';
import { forgetToken, readToken } from '../admin/token';
import { routeHash, type Route } from '../domain/routes';
import { playerById } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { MenuIcon } from '../ui/icons';
import { Medal } from '../ui/Medal';
import { Counted } from './Counted';
import { onOpenCounted } from './openCounted';
import styles from './SiteMenu.module.css';

/**
 * The end of the header. A visitor finds the way in, and a menu of the pages that are not the
 * league itself; whoever is signed in finds their own medal, which opens the same menu with
 * their own pages in it. The order is the one of all the owner's sites, signing out last and apart.
 */
export function SiteMenu() {
  const { t, name } = useI18n();
  const league = useLeague();
  const { signedIn, role, player: id } = useWho();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const [counting, setCounting] = useState(false);
  const close = () => setOpen(false);
  const count = () => {
    setOpen(false);
    setCounting(true);
  };
  const player = id == null ? undefined : playerById(league, id);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  useEffect(() => onOpenCounted(() => setCounting(true)), []);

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

  const mine: Route = { name: 'my-medal' };
  const page = (route: Route, label: string) => (
    <a className={styles.page} href={routeHash(route)} onClick={close}>
      {label}
    </a>
  );
  // Signed out here at once, also when the server cannot be told.
  const signOut = () => {
    const token = readToken();
    forgetToken();
    forgetRole();
    close();
    if (token)
      void import('../admin/api')
        .then(({ endSession }) => endSession(token))
        .catch(() => undefined);
  };
  return (
    <>
      {!signedIn && (
        <a className={styles.signIn} href={routeHash(mine)}>
          {t.signIn}
        </a>
      )}
      <Button
        icon={!player}
        variant="quiet"
        className={player ? styles.me : undefined}
        aria-haspopup="dialog"
        data-tour="menu"
        aria-label={player ? `${name(player)}, ${t.menu}` : t.menu}
        title={t.menu}
        onClick={() => setOpen(true)}
      >
        {player ? (
          <>
            <span className={styles.name}>{name(player)}</span>
            <Medal player={player} size={38} />
          </>
        ) : (
          <MenuIcon />
        )}
      </Button>
      <dialog
        ref={ref}
        className={styles.menu}
        aria-label={t.menu}
        onClose={close}
        onClick={(e) => e.target === ref.current && close()}
      >
        {signedIn && page(mine, t.mine.title)}
        <button type="button" className={styles.page} aria-haspopup="dialog" onClick={count}>
          {t.filterLabel}
        </button>
        {page({ name: 'how-to-use' }, t.tour.title)}
        {page({ name: 'settings' }, t.settings.title)}
        {page({ name: 'about' }, t.about)}
        {role === 'admin' && page({ name: 'admin' }, t.admin.title)}
        {role === 'manager' && page({ name: 'admin', edit: 'players' }, t.admin.players)}
        {signedIn && (
          <button type="button" className={`${styles.page} ${styles.out}`} onClick={signOut}>
            {t.settings.signOut}
          </button>
        )}
      </dialog>
      <Counted open={counting} onClose={() => setCounting(false)} />
    </>
  );
}
