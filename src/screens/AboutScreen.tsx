import { COMPETITIONS } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import { firstYear } from '../domain/stats';
import { csvBlob, downloadBlob, fileName } from '../export/download';
import { archiveCsv } from '../export/tables';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { DownloadIcon } from '../ui/icons';
import styles from './Admin.module.css';

/** What the site holds, all of it as one file, whose drawings it uses, and its version. */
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
        <h2>{t.members}</h2>
        <p>
          <a className={styles.link} href={routeHash({ name: 'my-medal' })}>
            {t.membersText}
          </a>
        </p>
      </section>
      <section className={styles.block}>
        <h2>{t.privacy.title}</h2>
        <p>
          <a className={styles.link} href={routeHash({ name: 'privacy' })}>
            {t.privacyShort}
          </a>
        </p>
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
      <p className="num">{t.version(__APP_VERSION__)}</p>
    </main>
  );
}
