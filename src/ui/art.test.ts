import { describe, expect, it } from 'vitest';
import { league } from '../domain/league';
import { medalOf } from './art';

describe('player medals', () => {
  it('every player has one of their own', () => {
    const files = league.players.map((p) => medalOf(p.id));
    expect(files).not.toContain(undefined);
    expect(new Set(files).size).toBe(league.players.length);
  });

  it('a player without a drawing yet is not an error', () => {
    expect(medalOf(999)).toBeUndefined();
  });
});
