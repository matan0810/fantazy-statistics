import { useState } from 'react';
import { corrected, CORRECTABLE, isCorrectable, type Correction } from '../../../shared/correction';
import { cleanText, LIMITS, seasonDoc } from '../../../shared/seasonDoc';
import { correctSeason } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { goTo } from '../../hooks/useRoute';
import { useSending } from '../../hooks/useSending';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Choice } from './Choice';
import { Differences } from './Differences';
import { Problem } from './Problem';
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
  const { busy, error, send } = useSending();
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

  if (looking && fix && after) {
    const publish = async () => {
      await leagueStore.follow(correctSeason(token, id, leagueStore.revision(), fix));
      goTo(routeHash({ name: 'season', id }));
    };
    return (
      <>
        <h2>{t.admin.fixTitle}</h2>
        <Differences before={doc} after={after} />
        <p className={styles.hint}>{t.admin.fixOnly}</p>
        <Problem error={error} />
        <div className={styles.actions}>
          <Button variant="primary" disabled={busy} onClick={() => void send(publish)}>
            {t.admin.fix}
          </Button>
          <Button disabled={busy} onClick={() => setLooking(false)}>
            {t.admin.back}
          </Button>
        </div>
      </>
    );
  }
  return (
    <>
      <Choice
        label={t.admin.who}
        value={player}
        options={doc.results.map((r) => {
          const who = playerById(league, r.player);
          return { value: String(r.player), label: who ? name(who) : '' };
        })}
        onChange={(next) => {
          setPlayer(next);
          setField('');
          setTyped('');
        }}
      />
      {result && (
        <Choice
          label={t.admin.what}
          value={field}
          options={fields.map((f) => ({ value: f, label: t[f] }))}
          onChange={(next) => {
            setField(next);
            setTyped('');
          }}
        />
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
