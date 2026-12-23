import { COMPETITIONS } from '../domain/competitions';
import { league } from '../domain/league';
import { firstYear } from '../domain/stats';
import { useI18n } from '../i18n/context';
import styles from './Footer.module.css';

/** What the site is, how much it holds, and who made the fonts and drawings it uses. */
export function Footer() {
  const { t } = useI18n();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p>
          {t.brand} · {t.founded(firstYear(league))}
        </p>
        <p>{t.counts(league.seasons.length, league.players.length, COMPETITIONS.length)}</p>
        <p>
          {t.medalCredit}{' '}
          <a href={`${import.meta.env.BASE_URL}licenses.txt`} target="_blank" rel="noreferrer">
            {t.licenses}
          </a>
        </p>
      </div>
    </footer>
  );
}
