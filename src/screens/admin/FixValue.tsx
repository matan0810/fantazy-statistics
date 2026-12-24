import { useState } from 'react';
import { corrected, CORRECTABLE, isCorrectable, type Correction } from '../../../shared/correction';
import { cleanText, LIMITS, seasonDoc } from '../../../shared/seasonDoc';
import { correctSeason } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Differences } from './Differences';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

/** One wrong value of a locked season: whose, which, the right one, and a last look. */
export function FixValue({ token, id }: { token: string; id: number }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const doc = seasonDoc(league, id);
  const [player, setPlayer] = useState('');
  const [field, setField] = useState('');
  const [typed, setTyped] = useState('');
  const [looking, setLooking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!doc) return null;

  const result = doc.results.find((r) => String(r.player) === player);
  // Only what is on record can be wrong: a value that was lost is not filled in here.
  const fields = CORRECTABLE.filter((f) => result && result[f] !== null);
  const from = result && isCorrectable(field) ? result[field] : null;
  const to = field === 'points' ? (/^\d{1,6}$/.test(typed) ? Number(typed) : '') : cleanText(typed);
  const fix: Correction | null =
    result && isCorrectable(field) && from !== null
      ? { player: result.player, field, from, to }
      : null;
  const after = fix ? corrected(doc, fix) : undefined;

  const send = async () => {
    if (!fix) return;
    setBusy(true);
    setProblem(null);
    try {
      const saved = await correctSeason(token, id, leagueStore.revision(), fix);
      await leagueStore.reach(saved.revision);
      goTo(routeHash({ name: 'season', id }));
    } catch (error) {
      setProblem(errorText(t, error));
      await leagueStore.refresh();
      setBusy(false);
    }
  };

  if (looking && after)
    return (
      <>
        <h2>{t.admin.fixTitle}</h2>
        <Differences before={doc} after={after} />
        <p className={styles.hint}>{t.admin.fixOnly}</p>
        {problem && <p role="alert">{problem}</p>}
        <div className={styles.actions}>
          <Button variant="primary" disabled={busy} onClick={() => void send()}>
            {t.admin.fix}
          </Button>
          <Button disabled={busy} onClick={() => setLooking(false)}>
            {t.admin.back}
          </Button>
        </div>
      </>
    );
  return (
    <>
      <label className={styles.field}>
        <span>{t.admin.who}</span>
        <select
          value={player}
          onChange={(e) => {
            setPlayer(e.target.value);
            setField('');
            setTyped('');
          }}
        >
          <option value="" disabled>
            {t.admin.choose}
          </option>
          {doc.results.map((r) => {
            const who = playerById(league, r.player);
            return (
              <option key={r.player} value={r.player}>
                {who && name(who)}
              </option>
            );
          })}
        </select>
      </label>
      {result && (
        <label className={styles.field}>
          <span>{t.admin.what}</span>
          <select
            value={field}
            onChange={(e) => {
              setField(e.target.value);
              setTyped('');
            }}
          >
            <option value="" disabled>
              {t.admin.choose}
            </option>
            {fields.map((f) => (
              <option key={f} value={f}>
                {t[f]}
              </option>
            ))}
          </select>
        </label>
      )}
      {from !== null && (
        <>
          <p>
            {t.admin.nowValue}: <bdi>{from}</bdi>
          </p>
          <label className={styles.field}>
            <span>{t.admin.toValue}</span>
            <input
              dir={field === 'points' ? undefined : 'auto'}
              inputMode={field === 'points' ? 'numeric' : undefined}
              maxLength={field === 'points' ? 6 : LIMITS.text}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </label>
          {typed && !after && <p role="status">{t.admin.noFix}</p>}
          <div className={styles.actions}>
            <Button disabled={!after} onClick={() => setLooking(true)}>
              {t.admin.toPreview}
            </Button>
          </div>
        </>
      )}
    </>
  );
}
