import { COMPETITIONS } from '../domain/competitions';
import { firstYear } from '../domain/stats';
import { csvBlob, downloadBlob, fileName } from '../export/download';
import { archiveCsv } from '../export/tables';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { DownloadIcon } from '../ui/icons';
import { PrivacyLink } from '../ui/PrivacyLink';
import styles from './Admin.module.css';

/** What the site holds, all of it as one file, whose drawings it uses, its version, and the way to
 * the privacy page. */
export function AboutScreen() {
  const { t, name } = useI18n();
  const league = useLeague();
  const save = () =>
    downloadBlob(
      csvBlob(archiveCsv(league, t, name)),
      fileName(`${t.brand} ${t.downloadArchive}`, 'csv'),
    );
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.about}</h1>
      <section className={styles.block}>
        <h2>{t.theLeague}</h2>
        <p>
          {t.founded(firstYear(league))} ·{' '}
          {t.counts(league.seasons.length, league.players.length, COMPETITIONS.length)}
        </p>
        <Button onClick={save} title={t.downloadArchiveHint}>
          <DownloadIcon />
          {t.downloadArchive}
        </Button>
      </section>
      <section className={styles.block}>
        <h2>{t.credits}</h2>
        <p>
          {t.medalCredit}{' '}
          <a
            className={styles.link}
            href={`${import.meta.env.BASE_URL}licenses.txt`}
            target="_blank"
            rel="noreferrer"
          >
            {t.licenses}
          </a>
        </p>
      </section>
      <p>
        <span className="num">{t.version(__APP_VERSION__)}</span> ·{' '}
        <PrivacyLink className={styles.link} />
      </p>
    </main>
  );
}
