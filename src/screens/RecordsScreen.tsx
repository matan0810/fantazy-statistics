import { useMemo } from 'react';
import { CompetitionFilter } from '../components/CompetitionFilter';
import { feats } from '../domain/feats';
import type { RecordChapterId } from '../domain/routes';
import { records } from '../domain/stats';
import { stories } from '../domain/stories';
import { useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Medal } from '../ui/Medal';
import { Row, Rows } from '../ui/Row';
import { Segmented } from '../ui/Segmented';
import { arrange } from './records/chapters';
import { recordCards } from './records/recordCards';
import { RecordHero } from './records/RecordHero';
import { storyCards } from './records/storyCards';
import styles from './Room.module.css';

/** Who is the most: one great record, and the rest a chapter at a time. */
export function RecordsScreen({ chapter = 'leaders' }: { chapter?: RecordChapterId }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const { active, filter, toggle } = useCompetitionFilter();
  // Everything below is derived from the chosen competitions alone.
  const { hero, chapters } = useMemo(
    () =>
      arrange([
        ...recordCards(records(league, filter), feats(league, filter), t, name),
        ...storyCards(stories(league, filter), t, name),
      ]),
    [league, filter, t, name],
  );
  // A single short competition can leave a chapter with nothing in it.
  const shown = chapters.filter((c) => c.cards.length > 0);
  const current = shown.find((c) => c.id === chapter) ?? shown[0];

  return (
    <main className={styles.list}>
      <h1 className={styles.title}>{t.recordsTitle}</h1>
      <CompetitionFilter active={active} onToggle={toggle} />
      {hero && <RecordHero card={hero} />}
      {current ? (
        <>
          <Segmented
            label={t.pickChapter}
            value={current.id}
            onChange={(id) => replaceRoute({ name: 'records', chapter: id })}
            options={shown.map((c) => ({ value: c.id, label: t.recordChapter[c.id] }))}
          />
          <Rows>
            {current.cards.map((c) => (
              <Row
                key={c.id}
                href={c.href}
                peek
                lead={<Medal player={c.player} size={48} />}
                title={c.label}
                sub={`${name(c.player)} · ${c.sub}`}
                value={c.signed ? <bdi dir="ltr">{c.value}</bdi> : c.value}
              />
            ))}
          </Rows>
        </>
      ) : (
        <p className={styles.empty}>{t.noCompetitions}</p>
      )}
    </main>
  );
}
