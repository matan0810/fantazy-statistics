import { useMemo, useState } from 'react';
import { RankLines } from '../charts/RankLines';
import { ChampionCup } from '../components/ChampionCup';
import { CompetitionChips } from '../components/CompetitionChips';
import { MedalTable } from '../components/MedalTable';
import { COMPETITIONS } from '../domain/competitions';
import { champions, medalTable, rankChart } from '../domain/stats';
import type { CompetitionId } from '../../shared/types';
import { useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { useLeague } from '../league';
import { useI18n } from '../i18n/context';
import { ChevronIcon } from '../ui/icons';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { Hero } from './home/Hero';
import styles from './Home.module.css';

export function Home() {
  const { t } = useI18n();
  const league = useLeague();
  const [comp, setComp] = useState<CompetitionId>('ucl');
  const chart = useMemo(() => rankChart(league, comp), [league, comp]);
  const latest = COMPETITIONS.flatMap((c) => champions(league, c.id).slice(0, 1));
  // the table follows the competitions chosen below it (and on the records page)
  const { active, filter, toggle } = useCompetitionFilter();
  const table = useMemo(() => medalTable(league, filter), [league, filter]);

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

        <Section
          title={t.legendsTitle}
          hint={t.legendsHint}
          id="medals"
          action={
            <a className={styles.more} href="#/records">
              {t.allRecords}
              <ChevronIcon />
            </a>
          }
        >
          {active.length ? (
            <MedalTable rows={table} />
          ) : (
            <p className={styles.empty}>{t.noCompetitions}</p>
          )}
          <CompetitionChips active={active} onToggle={toggle} />
        </Section>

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
      </div>
    </main>
  );
}
