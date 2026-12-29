import { expect, it } from 'vitest';
import { lastTop, mean, round1, top } from './numbers';

const items = [
  { id: 'a', value: 1 },
  { id: 'b', value: 3 },
  { id: 'c', value: 3 },
];
const value = (item: { value: number }) => item.value;

it('takes the first of the highest, or the last of them', () => {
  expect([top(items, value)?.id, lastTop(items, value)?.id]).toEqual(['b', 'c']);
  expect([top([], value), lastTop([], value)]).toEqual([undefined, undefined]);
  expect(
    items.map((i) => i.id),
    'the list is left as it was',
  ).toEqual(['a', 'b', 'c']);
});

it('averages and rounds to one digit', () => {
  expect(round1(mean([1, 2, 2]))).toBe(1.7);
});
