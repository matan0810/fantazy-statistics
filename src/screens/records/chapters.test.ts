import { describe, expect, it } from 'vitest';
import { feats } from '../../domain/feats';
import { league } from '../../domain/league';
import { records } from '../../domain/stats';
import { stories } from '../../domain/stories';
import type { CompetitionId } from '../../../shared/types';
import { STRINGS } from '../../i18n/strings';
import { arrange } from './chapters';
import { recordCards } from './recordCards';
import { storyCards } from './storyCards';

const all = (ids: CompetitionId[]) => {
  const filter = new Set(ids);
  const name = (p: { name: { he: string } }) => p.name.he;
  return [
    ...recordCards(records(league, filter), feats(league, filter), STRINGS.he, name),
    ...storyCards(stories(league, filter), STRINGS.he, name),
  ];
};

describe('the records page', () => {
  const cards = all(['ucl', 'world-cup', 'euro']);
  const { hero, features, chapters } = arrange(cards);
  const shown = [hero, ...features, ...chapters.flatMap((c) => c.cards)];

  it('shows every record exactly once', () => {
    expect(shown.map((c) => c?.id).sort()).toEqual(cards.map((c) => c.id).sort());
    expect(shown).toHaveLength(18);
  });

  it('opens with the titles', () => {
    expect(hero?.id).toBe('titles');
  });

  it('tells the stories of most of the league', () => {
    expect(new Set(shown.map((c) => c?.player.id)).size).toBeGreaterThanOrEqual(6);
  });

  it('leaves out records that a single short competition cannot give', () => {
    const cards = all(['euro']);
    const { features, chapters } = arrange(cards);
    expect(1 + features.length + chapters.flatMap((c) => c.cards).length).toBe(cards.length);
  });
});
