import { useMemo, useState } from 'react';
import { DownloadMenu } from '../components/DownloadMenu';
import { competition, seasonLabel } from '../domain/competitions';
import { seasonById, summarize } from '../domain/stats';
import { standingsCsv } from '../export/tables';
import { usePodiumReveal } from '../hooks/usePodiumReveal';
import { useLeague } from '../league';
import { useI18n } from '../i18n/context';
import { isolate } from '../i18n/isolate';
import { medalOf } from '../ui/art';
import { Button } from '../ui/Button';
import { PlayIcon, ProofIcon } from '../ui/icons';
import { SeasonPodium } from './season/Podium';
import { ProofDialog } from './season/ProofDialog';
import { SeasonNav } from './season/SeasonNav';
import { Standings } from './season/Standings';
import styles from './Season.module.css';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function SeasonScreen({ id }: { id: number }) {
  const { t, name, language } = useI18n();
  const league = useLeague();
  const [proofOpen, setProofOpen] = useState(false);
  const season = seasonById(league, id);
  const summary = useMemo(() => (season ? summarize(league, season) : null), [league, season]);
  const places = new Set(
    summary?.standings.map((p) => p.result.rank).filter((rank) => rank !== null && rank <= 3),
  );
  const { canReveal, revealing, reveal } = usePodiumReveal(id, places.size);
  if (!season || !summary) return null;

  const comp = competition(season.competition);
  const label = seasonLabel(season.year, season.competition);
  const title = `${t.competition[season.competition]} ${label}`;
  const proofs = (league.proofs.get(season.id) ?? []).map((p) => base + p);
  const { standings: table, margin, average } = summary;
  const top = table[0]?.result.points ?? 0;
  const facts = [
    t.fieldCount(table.length),
    margin !== null && t.titleMargin(margin),
    average !== null && t.averageOf(average),
  ].filter((f) => f !== false);

  return (
    <main className={styles.page}>
      <SeasonNav season={season} />

      <header className={styles.head}>
        <h1 className={styles.title}>{title}</h1>
        {season.name && <p className={styles.leagueName}>„{isolate(season.name)}”</p>}
      </header>

      <SeasonPodium competition={season.competition} table={table} revealing={revealing} />

      <div className={styles.board} data-hidden={revealing ? '' : undefined}>
        <div className={styles.boardBar}>
          <div>
            <h2 className={styles.boardTitle}>{t.finalStandings}</h2>
            <p className={styles.facts}>{facts.join(' · ')}</p>
          </div>
          <div className={styles.actions}>
            {canReveal && (
              <Button
                icon
                variant="quiet"
                onClick={reveal}
                aria-label={t.revealAgain}
                title={t.revealAgain}
              >
                <PlayIcon />
              </Button>
            )}
            {proofs.length > 0 && (
              <Button
                icon
                variant="quiet"
                onClick={() => setProofOpen(true)}
                aria-label={t.proof}
                title={t.proof}
              >
                <ProofIcon />
              </Button>
            )}
            <DownloadMenu
              compact
              title={`${title} · ${t.finalStandings}`}
              csv={() => standingsCsv(table, t, name)}
              image={() => ({
                eyebrow: `${t.brand} · ${t.finalStandings}`,
                title,
                subtitle: [season.name, t.fieldCount(table.length)].filter(Boolean).join(' · '),
                accent: comp.color,
                rtl: language === 'he',
                footer: t.brand,
                rows: table.map((p) => ({
                  rank: p.result.rank,
                  name: name(p.player),
                  color: p.player.color,
                  medal: medalOf(p.player.id),
                  sub: [p.result.team, p.result.coach && `${t.coach}: ${p.result.coach}`]
                    .filter((part) => part !== null)
                    .map(isolate)
                    .join(' · '),
                  value: p.result.points,
                  valueLabel: p.result.points === null ? '' : t.pointsShort,
                  note: p.gap ? `-${p.gap}` : null,
                  ratio: p.result.points !== null && top ? p.result.points / top : null,
                })),
              })}
            />
          </div>
        </div>
        <Standings table={table} />
      </div>

      {season.pointsLost && <p className={styles.note}>{t.pointsLostNote}</p>}
      <p className={styles.hint}>{t.keyboardHint}</p>

      {proofs.length > 0 && (
        <ProofDialog
          key={season.id}
          open={proofOpen}
          onClose={() => setProofOpen(false)}
          urls={proofs}
          title={title}
        />
      )}
    </main>
  );
}
