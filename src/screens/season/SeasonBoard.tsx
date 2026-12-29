import { useState } from 'react';
import type { Season } from '../../../shared/types';
import type { SeasonSummary } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { seasonTitle } from '../../i18n/seasonTitle';
import { useLeague } from '../../league';
import { proofUrl } from '../../league/proofUrl';
import { Button } from '../../ui/Button';
import { PlayIcon, ProofIcon } from '../../ui/icons';
import { ProofDialog } from './ProofDialog';
import styles from './SeasonBoard.module.css';
import { ShareSeason } from './ShareSeason';
import { Standings } from './Standings';

interface Props {
  season: Season;
  summary: SeasonSummary;
  /** The podium is being revealed, and the table would give it away. */
  hidden: boolean;
  /** Reveals the podium again; none where there is no ceremony. */
  onReveal: (() => void) | undefined;
}

/** Everything of a season under its podium: the final table, and what stands behind it. */
export function SeasonBoard({ season, summary, hidden, onReveal }: Props) {
  const { t } = useI18n();
  const league = useLeague();
  const [proofOpen, setProofOpen] = useState(false);
  const title = seasonTitle(t, season);
  const proofs = (league.proofs.get(season.id) ?? []).map(proofUrl);
  const { standings: table, margin, average } = summary;
  const facts = [
    t.fieldCount(table.length),
    margin !== null && t.titleMargin(margin),
    average !== null && t.averageOf(average),
  ].filter((f) => f !== false);

  return (
    <section className={styles.board} data-hidden={hidden ? '' : undefined}>
      <div className={styles.bar}>
        <div>
          <h2 className={styles.title}>{t.finalStandings}</h2>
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
        {onReveal && (
          <Button variant="quiet" onClick={onReveal}>
            <PlayIcon />
            {t.revealAgain}
          </Button>
        )}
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
    </section>
  );
}
