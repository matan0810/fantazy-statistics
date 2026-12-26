import { describe, expect, it } from 'vitest';
import { feats } from '../../domain/feats';
import { league } from '../../domain/league';
import { progress } from '../../domain/milestones';
import { records } from '../../domain/stats';
import { stories } from '../../domain/stories';
import type { CompetitionId } from '../../../shared/types';
import { STRINGS } from '../../i18n/strings';
import { arrange } from './chapters';
import { progressCards } from './progressCards';
import { recordCards } from './recordCards';
import { storyCards } from './storyCards';

const all = (ids: CompetitionId[]) => {
  const filter = new Set(ids);
  const name = (p: { name: { he: string } }) => p.name.he;
  return [
    ...progressCards(progress(league, filter), STRINGS.he, name),
    ...recordCards(records(league, filter), feats(league, filter), STRINGS.he, name),
    ...storyCards(stories(league, filter), STRINGS.he, name),
  ];
};

describe('the records page', () => {
  const cards = all(['ucl', 'world-cup', 'euro']);
  const chapters = arrange(cards);
  const shown = chapters.flatMap((c) => c.cards);

  it('shows every record exactly once', () => {
    expect(shown.map((c) => c.id).sort()).toEqual(cards.map((c) => c.id).sort());
    expect(shown).toHaveLength(21);
  });

  it('opens with progress and ends with the titles', () => {
    expect(chapters.map((c) => c.id)).toEqual(['progress', 'margins', 'stories', 'leaders']);
  });

  it('is about most of the league, and no one has a third of it', () => {
    const held = new Map<number, number>();
    for (const c of shown)
      for (const p of [c.player, ...(c.others ?? [])]) held.set(p.id, (held.get(p.id) ?? 0) + 1);
    expect(held.size).toBeGreaterThanOrEqual(8);
    expect(Math.max(...held.values()) * 3).toBeLessThan(shown.length);
  });

  it('leaves out records that a single short competition cannot give', () => {
    const cards = all(['euro']);
    expect(arrange(cards).flatMap((c) => c.cards)).toHaveLength(cards.length);
  });
});
