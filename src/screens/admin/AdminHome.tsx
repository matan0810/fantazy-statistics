import { toRaw } from '../../../shared/leagueDoc';
import { COMPETITIONS, seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { seasonsOf } from '../../domain/stats';
import { downloadBlob, fileName } from '../../export/download';
import { hasDraft } from '../../hooks/useDraft';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button, ButtonLink } from '../../ui/Button';
import { AccountActions } from './AccountActions';
import { ChangeLog } from './ChangeLog';
import styles from '../Admin.module.css';

/** What the owner can do: a new season, a correction, the log, and a copy of everything. */
export function AdminHome(props: { token: string; code: string; onLeave: () => void }) {
  const { t } = useI18n();
  const league = useLeague();
  const draft = hasDraft(null, league);
  const download = () => {
    const revision = leagueStore.revision();
    const text = JSON.stringify({ revision, ...toRaw(league) }, null, 2);
    downloadBlob(
      new Blob([text], { type: 'application/json' }),
      fileName(`pantheon ${revision}`, 'json'),
    );
  };
  return (
    <>
      <h1 className={styles.title}>{t.admin.title}</h1>
      <section className={styles.tasks} aria-label={t.admin.title}>
        <ButtonLink variant="primary" href={routeHash({ name: 'admin', edit: 'new' })}>
          {draft ? t.admin.continueSeason : t.admin.newSeason}
        </ButtonLink>
        <label className={styles.field}>
          <span>{t.admin.correct}</span>
          <select
            value=""
            onChange={(e) => goTo(routeHash({ name: 'admin', edit: Number(e.target.value) }))}
          >
            <option value="" disabled>
              {t.pickSeason}
            </option>
            {COMPETITIONS.map((c) => (
              <optgroup key={c.id} label={t.competition[c.id]}>
                {[...seasonsOf(league, c.id)]
                  .sort((a, b) => b.year - a.year)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {t.competition[c.id]} {seasonLabel(s.year, c.id)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      </section>
      <ChangeLog token={props.token} />
      <section className={styles.block} aria-labelledby="copy">
        <h2 id="copy">{t.admin.copy}</h2>
        <p>{t.admin.copyText}</p>
        <Button onClick={download}>{t.admin.download}</Button>
      </section>
      <section className={styles.block} aria-labelledby="account">
        <h2 id="account">{t.admin.account}</h2>
        <p>
          {t.admin.yourCode} <bdi dir="ltr">{props.code}</bdi>
        </p>
        <AccountActions token={props.token} onLeave={props.onLeave} />
      </section>
    </>
  );
}
