import { useMemo } from 'react';
import { CompetitionFilter } from '../components/CompetitionFilter';
import { feats } from '../domain/feats';
import { progress } from '../domain/milestones';
import type { RecordChapterId } from '../domain/routes';
import { records } from '../domain/stats';
import { stories } from '../domain/stories';
import { useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Segmented } from '../ui/Segmented';
import { arrange } from './records/chapters';
import { Plaques } from './records/Plaques';
import { progressCards } from './records/progressCards';
import { recordCards } from './records/recordCards';
import { storyCards } from './records/storyCards';
import styles from './Room.module.css';

/** What the league is proud of, a chapter at a time. No record is larger than another. */
export function RecordsScreen({ chapter = 'progress' }: { chapter?: RecordChapterId }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const { active, filter, toggle } = useCompetitionFilter();
  // Everything below is derived from the chosen competitions alone.
  const chapters = useMemo(
    () =>
      arrange([
        ...progressCards(progress(league, filter), t, name),
        ...recordCards(records(league, filter), feats(league, filter), t, name),
        ...storyCards(stories(league, filter), t, name),
      ]),
    [league, filter, t, name],
  );
  // A single short competition can leave a chapter with nothing in it.
  const shown = chapters.filter((c) => c.cards.length > 0);
  const current = shown.find((c) => c.id === chapter) ?? shown[0];

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.recordsTitle}</h1>
      <CompetitionFilter active={active} onToggle={toggle} />
      {current ? (
        <>
          <Segmented
            label={t.pickChapter}
            value={current.id}
            onChange={(id) => replaceRoute({ name: 'records', chapter: id })}
            options={shown.map((c) => ({ value: c.id, label: t.recordChapter[c.id] }))}
          />
          <Plaques key={current.id} cards={current.cards} />
        </>
      ) : (
        <p className={styles.empty}>{t.noCompetitions}</p>
      )}
    </main>
  );
}
