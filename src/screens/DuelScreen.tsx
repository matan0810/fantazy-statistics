import { useMemo, useState } from 'react';
import { seasonLabel } from '../domain/competitions';
import { duel, type DuelSide } from '../domain/duel';
import { routeHash } from '../domain/routes';
import { playerById } from '../domain/stats';
import { replaceAddress } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Section } from '../ui/Section';
import { DuelHead } from './duel/DuelHead';
import { Encounters } from './duel/Encounters';
import styles from './Duel.module.css';

/** Any two players against each other: the balance, the margins and every season they shared. */
export function DuelScreen({ ids: fromAddress }: { ids: [number, number] }) {
  const { t } = useI18n();
  const league = useLeague();
  const [[first, second], setIds] = useState(fromAddress);
  const result = useMemo(() => duel(league, first, second), [league, first, second]);
  const players = [playerById(league, first), playerById(league, second)] as const;
  if (!players[0] || !players[1]) return null;

  // Picking the other one swaps the two. The choice is written into the address, to be shared.
  const pick = (who: 0 | 1, id: number) => {
    const other = who === 0 ? second : first;
    const mine = who === 0 ? first : second;
    const rival = id === other ? mine : other;
    const next: [number, number] = who === 0 ? [id, rival] : [rival, id];
    setIds(next);
    replaceAddress(routeHash({ name: 'duel', ids: next }));
  };

  const biggest = ({ biggest: e }: DuelSide) =>
    e && {
      value: `+${e.gap ?? 0}`,
      note: `${t.competitionShort[e.season.competition]} ${seasonLabel(e.season.year, e.season.competition)}`,
    };
  const rows = [
    { label: t.duelTitles, of: (s: DuelSide) => ({ value: String(s.titles), note: '' }) },
    { label: t.duelStreak, of: (s: DuelSide) => ({ value: String(s.streak), note: '' }) },
    { label: t.duelBiggest, of: (s: DuelSide) => biggest(s) ?? { value: '–', note: '' } },
  ];

  return (
    <main className={styles.page}>
      <DuelHead players={[players[0], players[1]]} sides={result.sides} onPick={pick} />
      {result.encounters.length === 0 ? (
        <p className={styles.empty}>{t.duelNever}</p>
      ) : (
        <>
          <dl className={styles.facts}>
            {rows.map(({ label, of }) => (
              <div key={label} className={styles.fact}>
                <dt>{label}</dt>
                {result.sides.map((side, i) => {
                  const { value, note } = of(side);
                  return (
                    <dd key={i} className="num">
                      <bdi dir="ltr">{value}</bdi>
                      {note && <small>{note}</small>}
                    </dd>
                  );
                })}
              </div>
            ))}
          </dl>
          <Section title={t.duelMeetings} id="meetings">
            <Encounters list={result.encounters} />
          </Section>
        </>
      )}
    </main>
  );
}
