import { expect, it } from 'vitest';
import { league } from './league';
import { openedBefore, readOpened } from './opened';

it('leaves only the season entered last to a new device', () => {
  const opened = openedBefore(league);
  expect(opened).toHaveLength(league.seasons.length - 1);
  expect(opened).not.toContain(Math.max(...league.seasons.map((s) => s.id)));
});

it('reads back ids alone, whatever was stored', () => {
  expect(readOpened([1, 2, '3', -4, 1.5, null, { id: 5 }])).toEqual([1, 2]);
  for (const bad of [null, 'x', { 0: 1 }, 7, Array(2000).fill(1)])
    expect(readOpened(bad)).toBeUndefined();
});
