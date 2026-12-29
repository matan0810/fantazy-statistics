import { describe, expect, it } from 'vitest';
import { league } from '../../domain/league';
import { feats } from '../../domain/feats';
import { records } from '../../domain/records';
import type { CompetitionId } from '../../../shared/types';
import { STRINGS } from '../../i18n/strings';
import { recordCards } from './recordCards';

const filter = new Set<CompetitionId>(['ucl', 'world-cup', 'euro']);
const cards = recordCards(
  records(league, filter),
  feats(league, filter),
  STRINGS.he,
  (p) => p.name.he,
);
const card = (key: string) => cards.find((c) => c.id === key);

describe('record cards', () => {
  it('opens a streak on the competition it was set in', () => {
    expect(card('streak')?.href).toBe('#/player/4/ucl');
  });

  it('opens a title race on its season', () => {
    expect(card('biggest')?.href).toBe('#/season/20');
    expect(card('leap')?.sub).toContain('ממקום 5 למקום 1');
  });

  it('names the rival', () => {
    expect(card('rivalry')).toMatchObject({ value: '8-7', href: '#/duel/1/2' });
    expect(card('rivalry')?.sub).toContain('מול נתי');
  });

  it('names everyone who shares a record', () => {
    expect(card('seasons')?.player.id).toBe(4);
    expect(card('seasons')?.others?.map((p) => p.id)).toEqual([2]);
  });

  it('opens career totals on the player', () => {
    expect(card('titles')?.href).toBe('#/player/4');
  });
});
