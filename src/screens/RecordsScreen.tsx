import { useMemo } from 'react';
import { CompetitionChips } from '../components/CompetitionChips';
import { DownloadMenu } from '../components/DownloadMenu';
import { MedalTable } from '../components/MedalTable';
import { feats } from '../domain/feats';
import { stories } from '../domain/stories';
import { medalTable, records } from '../domain/stats';
import { medalCsv } from '../export/tables';
import { useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { useLeague } from '../league';
import { useI18n } from '../i18n/context';
import { medalOf } from '../ui/art';
import { Section } from '../ui/Section';
import { ChampionsRoll } from './records/ChampionsRoll';
import { arrange } from './records/chapters';
import { RecordChapter } from './records/RecordChapter';
import { RecordFeatures } from './records/RecordFeature';
import { RecordHero } from './records/RecordHero';
import { recordCards } from './records/recordCards';
import { storyCards } from './records/storyCards';
import styles from './Records.module.css';

export function RecordsScreen() {
  const { t, name, language } = useI18n();
  const league = useLeague();
  const { active, filter, toggle } = useCompetitionFilter();
  // Everything below is derived from the chosen competitions alone.
  const { table, r, f, s } = useMemo(
    () => ({
      table: medalTable(league, filter),
      r: records(league, filter),
      f: feats(league, filter),
      s: stories(league, filter),
    }),
    [league, filter],
  );
  const { hero, features, chapters } = arrange([
    ...recordCards(r, f, t, name),
    ...storyCards(s, t, name),
  ]);
  const maxTitles = table[0]?.titles || 1;
  const empty = active.length === 0;

  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <RecordHero card={hero} />
        <div className={styles.toolbar}>
          <CompetitionChips active={active} onToggle={toggle} />
          {!empty && (
            <DownloadMenu
              compact
              title={`${t.brand} · ${t.medalTable}`}
              csv={() => medalCsv(table, t, name)}
              image={() => ({
                eyebrow: `${t.brand} · ${t.recordsTitle}`,
                title: t.medalTable,
                subtitle: active.map((id) => t.competition[id]).join(' · '),
                accent: '#c8a96a',
                rtl: language === 'he',
                footer: t.brand,
                rows: table.map((row, i) => ({
                  rank: i + 1,
                  name: name(row.player),
                  color: row.player.color,
                  medal: medalOf(row.player.id),
                  sub: `${t.seconds} ${row.seconds} · ${t.thirds} ${row.thirds} · ${t.seasonCount(row.appearances)}`,
                  value: row.titles,
                  valueLabel: t.titles,
                  note: null,
                  ratio: row.titles / maxTitles,
                })),
              })}
            />
          )}
        </div>
      </div>

      {empty ? (
        <p className={styles.empty}>{t.noCompetitions}</p>
      ) : (
        <>
          <RecordFeatures cards={features} />

          <div className={styles.chapters}>
            {chapters.map((c) => (
              <RecordChapter key={c.id} title={t.recordChapter[c.id]} cards={c.cards} />
            ))}
          </div>

          <Section title={t.medalTable} hint={t.medalTableHint} id="medals">
            <MedalTable rows={table} />
          </Section>

          <Section title={t.championsRoll} id="roll">
            <ChampionsRoll competitions={active} />
          </Section>
        </>
      )}
    </main>
  );
}
