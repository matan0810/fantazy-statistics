import { useMemo, useState } from 'react';
import { RankLines } from '../charts/RankLines';
import { ChampionCup } from '../components/ChampionCup';
import { COMPETITIONS } from '../domain/competitions';
import { champions, rankChart } from '../domain/stats';
import type { CompetitionId } from '../../shared/types';
import { useLeague } from '../league';
import { useI18n } from '../i18n/context';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { Hero } from './home/Hero';
import { Legends } from './home/Legends';
import { QuizTeaser } from './home/QuizTeaser';
import styles from './Home.module.css';

export function Home() {
  const { t } = useI18n();
  const league = useLeague();
  const [comp, setComp] = useState<CompetitionId>('ucl');
  const chart = useMemo(() => rankChart(league, comp), [league, comp]);
  const latest = COMPETITIONS.flatMap((c) => champions(league, c.id).slice(0, 1));

  return (
    <main>
      <Hero />
      <div className={styles.page}>
        <Section title={t.wallTitle} id="wall">
          <div className={styles.cups} data-stagger>
            {latest.map((entry) => (
              <ChampionCup key={entry.season.id} entry={entry} />
            ))}
          </div>
        </Section>

        <Legends />

        <Section title={t.linesTitle} hint={t.linesHint} id="lines">
          <div className={styles.tabs}>
            <Segmented
              label={t.pickCompetition}
              value={comp}
              onChange={setComp}
              options={COMPETITIONS.map((c) => ({
                value: c.id,
                label: t.competitionShort[c.id],
              }))}
            />
          </div>
          <RankLines chart={chart} />
        </Section>

        <QuizTeaser />
      </div>
    </main>
  );
}
