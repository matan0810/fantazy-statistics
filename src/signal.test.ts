import { expect, it, vi } from 'vitest';
import { signal } from './signal';

it('tells whoever listens, until they stop', () => {
  const { subscribe, tell } = signal();
  const [one, two] = [vi.fn(), vi.fn()];
  const stop = subscribe(one);
  subscribe(two);
  tell();
  stop();
  tell();
  expect([one.mock.calls.length, two.mock.calls.length]).toEqual([1, 2]);
});
