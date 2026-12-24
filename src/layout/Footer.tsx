import { routeHash } from '../domain/routes';
import { firstYear } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import styles from './Footer.module.css';

/** One line: the site, since when, and its version, which opens the page about it. */
export function Footer() {
  const { t } = useI18n();
  const league = useLeague();
  return (
    <footer className={styles.footer}>
      {t.brand} · {t.founded(firstYear(league))} ·{' '}
      <a className="num" href={routeHash({ name: 'about' })} title={t.about}>
        v{__APP_VERSION__}
      </a>
    </footer>
  );
}
