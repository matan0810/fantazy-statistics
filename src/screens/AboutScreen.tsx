import { NEWS, SUPPORT } from '../contact';
import { COMPETITIONS } from '../domain/competitions';
import { firstYear } from '../domain/stats';
import { downloadBlob, fileName, jsonBlob, sheetsBlob } from '../export/download';
import { leagueData, leagueSheets } from '../export/tables';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { DownloadIcon } from '../ui/icons';
import styles from './Admin.module.css';

/** What the site holds, all of it as a file, what is new, whom to write to, and whose drawings it uses. */
export function AboutScreen() {
  const { t, name } = useI18n();
  const league = useLeague();
  const save = (kind: 'xlsx' | 'json') => {
    const now = new Date();
    const file =
      kind === 'json'
        ? jsonBlob(leagueData(league, now))
        : sheetsBlob(leagueSheets(league, t, name), t.dir === 'rtl');
    // The day here, not in UTC.
    downloadBlob(file, fileName(`${t.brand} ${now.toLocaleDateString('sv')}`, kind));
  };
  const away = { className: styles.link, target: '_blank', rel: 'noreferrer' };
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.about}</h1>
      <section className={styles.block}>
        <h2>{t.theLeague}</h2>
        <p>
          {t.founded(firstYear(league))} ·{' '}
          {t.counts(league.seasons.length, league.players.length, COMPETITIONS.length)}
        </p>
      </section>
      <section className={styles.block}>
        <h2>{t.downloadArchive}</h2>
        <div className={styles.tasks}>
          <Button onClick={() => save('xlsx')}>
            <DownloadIcon />
            {t.excel}
          </Button>
          <Button onClick={() => save('json')}>
            <DownloadIcon />
            JSON
          </Button>
        </div>
      </section>
      <section className={styles.block}>
        <h2>{t.credits}</h2>
        <p>
          {t.medalCredit}{' '}
          <a {...away} href={`${import.meta.env.BASE_URL}licenses.txt`}>
            {t.licenses}
          </a>
        </p>
      </section>
      <p>
        <span className="num">{t.version(__APP_VERSION__)}</span> ·{' '}
        <a {...away} href={NEWS}>
          {t.news}
        </a>{' '}
        ·{' '}
        <a className={styles.link} href={`mailto:${SUPPORT}`}>
          {t.contact}
        </a>
      </p>
    </main>
  );
}
