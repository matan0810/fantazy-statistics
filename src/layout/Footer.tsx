import { routeHash, type Route } from '../domain/routes';
import { firstYear } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { PrivacyLink } from '../ui/PrivacyLink';
import styles from './Footer.module.css';

/** These have a line of their own to privacy, and it is on a page once. */
const HAS_PRIVACY: Route['name'][] = ['about', 'settings'];

/** One line: what the site is, since when, its version, which opens the page about it, and privacy. */
export function Footer({ route }: { route: Route }) {
  const { t } = useI18n();
  const league = useLeague();
  return (
    <footer className={styles.footer}>
      {t.league} · {t.founded(firstYear(league))} ·{' '}
      <span className={styles.links}>
        <a className="num" href={routeHash({ name: 'about' })} title={t.about}>
          v{__APP_VERSION__}
        </a>
        {!HAS_PRIVACY.includes(route.name) && (
          <>
            {' '}
            · <PrivacyLink />
          </>
        )}
      </span>
    </footer>
  );
}
