import { COMPETITIONS } from '../domain/competitions';
import { firstYear } from '../domain/stats';
import { downloadBlob, fileName, jsonBlob, sheetsBlob } from '../export/download';
import { leagueData, leagueSheets } from '../export/tables';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { DownloadIcon } from '../ui/icons';
import { privacyPage } from '../ui/privacyPage';
import { Row } from '../ui/Row';
import { Rows } from '../ui/Rows';
import styles from './Admin.module.css';

/** What the site holds, all of it as a file, whose drawings it uses, privacy and its version. */
export function AboutScreen() {
  const { t, name, language } = useI18n();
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
          <a
            className={styles.link}
            target="_blank"
            rel="noreferrer"
            href={`${import.meta.env.BASE_URL}licenses.txt`}
          >
            {t.licenses}
          </a>
        </p>
      </section>
      <Rows>
        <Row href={privacyPage(language)} title={t.privacy} />
      </Rows>
      <p className="num">{t.version(__APP_VERSION__)}</p>
    </main>
  );
}
