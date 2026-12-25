import { useEffect, useRef, useState } from 'react';
import { readRole } from '../admin/role';
import { routeHash, type Route } from '../domain/routes';
import { useI18n } from '../i18n/context';
import { Button } from '../ui/Button';
import { MenuIcon } from '../ui/icons';
import lines from '../ui/Lines.module.css';
import styles from './SiteMenu.module.css';

/**
 * The header's one button: the pages that are not the league itself. Whoever signed in on this
 * device finds their own pages first; a visitor is shown the settings and About alone.
 */
export function SiteMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const role = readRole();
  const mine: Route = { name: 'my-medal' };
  const pages: { route: Route; label: string }[] = [
    ...(role === 'none' ? [] : [{ route: mine, label: t.mine.title }]),
    ...(role === 'admin' ? [{ route: { name: 'admin' } as const, label: t.admin.title }] : []),
    ...(role === 'manager'
      ? [{ route: { name: 'admin', edit: 'players' } as const, label: t.admin.players }]
      : []),
    { route: { name: 'settings' }, label: t.settings.title },
    { route: { name: 'about' }, label: t.about },
  ];
  return (
    <>
      <Button
        icon
        variant="quiet"
        aria-haspopup="dialog"
        aria-label={t.menu}
        title={t.menu}
        onClick={() => setOpen(true)}
      >
        <MenuIcon />
      </Button>
      <dialog
        ref={ref}
        className={styles.sheet}
        aria-label={t.menu}
        onClose={close}
        onClick={(e) => e.target === ref.current && close()}
      >
        <div className={styles.rows}>
          {pages.map(({ route, label }) => (
            <a key={label} className={lines.row} href={routeHash(route)} onClick={close}>
              {label}
            </a>
          ))}
        </div>
      </dialog>
    </>
  );
}
