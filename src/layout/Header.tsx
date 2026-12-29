import { roomOf, routeHash, type Room, type Route } from '../domain/routes';
import { toTop } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import styles from './Header.module.css';
import { Logo } from './Logo';
import { RoomIcon } from './RoomIcon';
import { SiteMenu } from './SiteMenu';

const ROOMS: readonly Room[] = ['home', 'seasons', 'players', 'records'];

/** The site's name, its four rooms with the one the reader is in lit, and the menu. */
export function Header({ route }: { route: Route }) {
  const { t } = useI18n();
  const room = roomOf(route);
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <a className={styles.brand} href="#/" onClick={toTop}>
          <Logo />
        </a>
        <nav className={styles.nav} aria-label={t.navLabel}>
          {ROOMS.map((name) => (
            <a
              key={name}
              className={styles.link}
              href={routeHash({ name })}
              data-tour={name}
              onClick={toTop}
              aria-current={
                name !== room ? undefined : route.name === name || name === 'home' ? 'page' : 'true'
              }
            >
              <RoomIcon room={name} />
              {t.nav[name]}
            </a>
          ))}
        </nav>
        <div className={styles.end}>
          <SiteMenu />
        </div>
      </div>
    </header>
  );
}
