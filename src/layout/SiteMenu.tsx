import { useEffect, useRef, useState } from 'react';
import { rememberRole, useWho } from '../admin/role';
import { readToken } from '../admin/token';
import { routeHash, type Route } from '../domain/routes';
import { playerById } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { MenuIcon } from '../ui/icons';
import { Medal } from '../ui/Medal';
import styles from './SiteMenu.module.css';

/**
 * The end of the header. A visitor finds the way in, and a menu of the pages that are not the
 * league itself; whoever is signed in finds their own medal, which opens the same menu with
 * their pages first.
 */
export function SiteMenu() {
  const { t, name } = useI18n();
  const league = useLeague();
  const { signedIn, role, player: id } = useWho();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => setOpen(false);
  const player = id == null ? undefined : playerById(league, id);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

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
  const pages: { route: Route; label: string }[] = [
    ...(signedIn ? [{ route: mine, label: t.mine.title }] : []),
    ...(role === 'admin' ? [{ route: { name: 'admin' } as const, label: t.admin.title }] : []),
    ...(role === 'manager'
      ? [{ route: { name: 'admin', edit: 'players' } as const, label: t.admin.players }]
      : []),
    { route: { name: 'settings' }, label: t.settings.title },
    { route: { name: 'about' }, label: t.about },
  ];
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
        {pages.map(({ route, label }) => (
          <a key={label} className={styles.page} href={routeHash(route)} onClick={close}>
            {label}
          </a>
        ))}
      </dialog>
    </>
  );
}
