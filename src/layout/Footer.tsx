import { routeHash } from '../domain/routes';
import { firstYear } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { PrivacyLink } from '../ui/PrivacyLink';
import styles from './Footer.module.css';

/** One line: what the site is, since when, its version, which opens the page about it, and privacy. */
export function Footer() {
  const { t } = useI18n();
  const league = useLeague();
  return (
    <footer className={styles.footer}>
      {t.league} · {t.founded(firstYear(league))} ·{' '}
      <span className={styles.links}>
        <a className="num" href={routeHash({ name: 'about' })} title={t.about}>
          v{__APP_VERSION__}
        </a>{' '}
        · <PrivacyLink />
      </span>
    </footer>
  );
}
