import { toRaw } from '../../../shared/leagueDoc';
import { askOverview } from '../../admin/api';
import { COMPETITIONS } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { seasonsOf } from '../../domain/stats';
import { downloadBlob, fileName, jsonBlob } from '../../export/download';
import { hasDraft } from '../../hooks/useDraft';
import { useAnswer } from '../../hooks/useAnswer';
import { goTo } from '../../hooks/useRoute';
import { useSite, type Run } from '../../hooks/useSite';
import { useI18n } from '../../i18n/context';
import { seasonTitle } from '../../i18n/seasonTitle';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { ButtonLink } from '../../ui/ButtonLink';
import { ChangeLog } from './ChangeLog';
import { Health } from './Health';
import { MessageForm } from './MessageForm';
import { Problem } from './Problem';
import { SiteNumbers } from './SiteNumbers';
import { StopSignIn } from './StopSignIn';
import styles from '../Admin.module.css';

/**
 * What the owner can do. The order is the one of all the owner's sites: what the league needs, the
 * site in numbers, a message to everyone, health, the log, and what is dangerous last.
 */
export function AdminHome({ token }: { token: string }) {
  const { t } = useI18n();
  const league = useLeague();
  const { answer: overview, error, load } = useAnswer(askOverview, token);
  const site = useSite(token);
  // Whatever is done to the site has its line in the log.
  const run: Run = async (call) => {
    await site.run(call);
    await load();
  };
  const draft = hasDraft(null, league);
  const isOpen = (id: number) => overview?.open.some((o) => o.season === id);
  const download = () => {
    const revision = leagueStore.revision();
    downloadBlob(
      jsonBlob({ revision, ...toRaw(league) }),
      fileName(`hall-of-fame ${revision}`, 'json'),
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
                {seasonsOf(league, c.id).map((s) => (
                  <option key={s.id} value={s.id}>
                    {seasonTitle(t, s)}
                    {overview && ` · ${isOpen(s.id) ? t.admin.open : t.admin.locked}`}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </section>
      <p className={styles.hint}>{t.admin.lockHint}</p>
      <section className={styles.block} aria-labelledby="players">
        <h2 id="players">{t.admin.players}</h2>
        <p>{t.admin.playersText}</p>
        <ButtonLink href={routeHash({ name: 'admin', edit: 'players' })}>
          {t.admin.toPlayers}
        </ButtonLink>
      </section>
      <Problem error={site.error} />
      {site.overview && (
        <>
          <SiteNumbers site={site.overview} open={overview?.open.length ?? null} />
          <MessageForm token={token} now={site.overview.message} run={run} />
          <Health token={token} site={site.overview} run={run} />
        </>
      )}
      <ChangeLog token={token} overview={overview} error={error} onUndone={load} />
      <section className={styles.block} aria-labelledby="copy">
        <h2 id="copy">{t.admin.copy}</h2>
        <p>{t.admin.copyText}</p>
        <Button onClick={download}>{t.admin.download}</Button>
      </section>
      {site.overview && <StopSignIn token={token} paused={site.overview.paused} run={run} />}
    </>
  );
}
