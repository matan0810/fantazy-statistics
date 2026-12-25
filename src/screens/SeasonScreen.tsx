import { useMemo, useState } from 'react';
import { seasonLabel } from '../domain/competitions';
import { seasonById, seasonsOf, summarize } from '../domain/stats';
import { usePodiumReveal } from '../hooks/usePodiumReveal';
import { navigate } from '../hooks/useRoute';
import { useSwipe } from '../hooks/useSwipe';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { proofUrl } from '../league/proofUrl';
import { Button } from '../ui/Button';
import { PlayIcon, ProofIcon } from '../ui/icons';
import { SeasonPodium } from './season/Podium';
import { ProofDialog } from './season/ProofDialog';
import { SeasonHead } from './season/SeasonHead';
import { ShareSeason } from './season/ShareSeason';
import { Standings } from './season/Standings';
import styles from './Season.module.css';

export function SeasonScreen({ id }: { id: number }) {
  const { t, language } = useI18n();
  const league = useLeague();
  const [proofOpen, setProofOpen] = useState(false);
  const season = seasonById(league, id);
  const summary = useMemo(() => (season ? summarize(league, season) : null), [league, season]);
  const places = new Set(
    summary?.standings.map((p) => p.result.rank).filter((rank) => rank !== null && rank <= 3),
  );
  const { canReveal, revealing, reveal } = usePodiumReveal(id, places.size);
  const list = season ? seasonsOf(league, season.competition) : [];
  const at = list.findIndex((s) => s.id === id);
  const later = list[at - 1];
  const earlier = list[at + 1];
  // The page follows the finger, as a page of a book does: swiped aside, it brings what is there.
  const swipe = useSwipe((to) => {
    const next = (to === 'right') === (language === 'he') ? later : earlier;
    if (next) navigate({ name: 'season', id: next.id });
  });
  if (!season || !summary) return null;

  const title = `${t.competition[season.competition]} ${seasonLabel(season.year, season.competition)}`;
  const proofs = (league.proofs.get(season.id) ?? []).map(proofUrl);
  const { standings: table, margin, average } = summary;
  const facts = [
    t.fieldCount(table.length),
    margin !== null && t.titleMargin(margin),
    average !== null && t.averageOf(average),
  ].filter((f) => f !== false);

  return (
    <main className={styles.page} {...swipe}>
      <SeasonHead season={season} earlier={earlier} later={later} />

      <SeasonPodium competition={season.competition} table={table} revealing={revealing} />

      <div className={styles.board} data-hidden={revealing ? '' : undefined}>
        <div className={styles.boardBar}>
          <div>
            <h2 className={styles.boardTitle}>{t.finalStandings}</h2>
            <p className={styles.facts}>{facts.join(' · ')}</p>
          </div>
          <ShareSeason season={season} table={table} title={title} />
        </div>
        <Standings table={table} />
        {/* What stands behind the table comes after it, for whoever looks for it. */}
        <div className={styles.after}>
          {proofs.length > 0 && (
            <Button variant="quiet" onClick={() => setProofOpen(true)}>
              <ProofIcon />
              {t.proof}
            </Button>
          )}
          {canReveal && (
            <Button variant="quiet" onClick={reveal}>
              <PlayIcon />
              {t.revealAgain}
            </Button>
          )}
        </div>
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
