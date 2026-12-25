import { useEffect, useRef, useState } from 'react';
import { readRole } from '../admin/role';
import { readToken } from '../admin/token';
import { routeHash, type Route } from '../domain/routes';
import { useI18n } from '../i18n/context';
import type { Language } from '../i18n/strings';
import { setLook, useLook, type Look } from '../look/look';
import { Button } from '../ui/Button';
import { MenuIcon } from '../ui/icons';
import { Choice } from './Choice';
import styles from './SiteMenu.module.css';

// Each language is written in its own name, so whoever needs it can find it.
const LANGUAGES: Record<Language, string> = { he: 'עברית', en: 'English' };

/**
 * The header's one button, for everything that is not the league itself: how the site looks,
 * its language, and the page about it. Whoever signed in on this device finds their own pages
 * here too; a visitor is shown neither, and signs in from About.
 */
export function SiteMenu() {
  const { t, language, setLanguage } = useI18n();
  const look = useLook();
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
  const pages: { route: Route; label: string; note?: string }[] = [
    ...(role === 'none' ? [] : [{ route: mine, label: t.mine.title }]),
    ...(role === 'admin' ? [{ route: { name: 'admin' } as const, label: t.admin.title }] : []),
    ...(role === 'manager'
      ? [{ route: { name: 'admin', edit: 'players' } as const, label: t.admin.players }]
      : []),
    ...(readToken() ? [{ route: { name: 'account' } as const, label: t.admin.account }] : []),
    { route: { name: 'about' }, label: t.about, note: t.aboutEntry },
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
          <Choice<Look>
            label={t.look}
            value={look}
            options={[
              { value: 'light', label: t.looks.light },
              { value: 'dark', label: t.looks.dark },
            ]}
            onChange={setLook}
          />
          <Choice<Language>
            label={t.languageLabel}
            value={language}
            options={[
              { value: 'he', label: LANGUAGES.he },
              { value: 'en', label: LANGUAGES.en },
            ]}
            onChange={setLanguage}
          />
          {pages.map(({ route, label, note }) => (
            <a key={label} className={styles.row} href={routeHash(route)} onClick={close}>
              {label}
              {note && <span className={styles.note}>{note}</span>}
            </a>
          ))}
        </div>
      </dialog>
    </>
  );
}
