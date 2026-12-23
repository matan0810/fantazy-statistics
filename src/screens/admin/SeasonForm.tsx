import { LIMITS } from '../../../shared/seasonDoc';
import type { League } from '../../../shared/types';
import { placed, type Draft, type DraftRow } from '../../admin/draft';
import { COMPETITIONS } from '../../domain/competitions';
import { useI18n } from '../../i18n/context';
import { Pictures } from './Pictures';
import { ResultFields } from './ResultFields';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  league: League;
  draft: Draft;
  onChange: (step: (from: Draft) => Partial<Draft>) => void;
}

/** Everything there is to say about one season. */
export function SeasonForm({ token, league, draft, onChange }: Props) {
  const { t } = useI18n();
  const set = (part: Partial<Draft>) => onChange(() => part);
  const setRow = (row: DraftRow) =>
    onChange((from) => {
      const rows = from.rows.map((r) => (r.player === row.player ? row : r));
      const before = from.rows.find((r) => r.player === row.player);
      // Only new points move the places, so one that was set by hand stays.
      return { rows: before?.points === row.points ? rows : placed(rows) };
    });
  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>{t.pickCompetition}</span>
          <select
            value={draft.competition}
            onChange={(e) => {
              const picked = COMPETITIONS.find((c) => c.id === e.target.value);
              if (picked) set({ competition: picked.id });
            }}
          >
            {COMPETITIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {t.competition[c.id]}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span>{t.admin.year}</span>
          <input
            inputMode="numeric"
            maxLength={4}
            value={draft.year}
            onChange={(e) => set({ year: e.target.value })}
          />
        </label>
        <label className={styles.field}>
          <span>{t.admin.leagueName}</span>
          <input
            dir="auto"
            maxLength={LIMITS.text}
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </label>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={draft.pointsLost}
          onChange={(e) => set({ pointsLost: e.target.checked })}
        />
        {t.admin.pointsLost}
      </label>
      <p className={styles.hint}>{draft.pointsLost ? t.admin.placesHint : t.admin.pointsHint}</p>
      <ul className={styles.rows}>
        {draft.rows.map((row) => {
          const player = league.players.find((p) => p.id === row.player);
          return (
            player && (
              <ResultFields
                key={row.player}
                player={player}
                row={row}
                pointsLost={draft.pointsLost}
                onChange={setRow}
              />
            )
          );
        })}
      </ul>
      <Pictures
        token={token}
        paths={draft.proofs}
        onChange={(step) => onChange((from) => ({ proofs: step(from.proofs) }))}
      />
    </form>
  );
}
