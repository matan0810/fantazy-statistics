import { expect, it } from 'vitest';
import { menuStep } from './menuStep';

it('walks a menu with the arrows, round and round', () => {
  expect(menuStep('ArrowDown', 0, 3)).toBe(1);
  expect(menuStep('ArrowDown', 2, 3)).toBe(0);
  expect(menuStep('ArrowUp', 2, 3)).toBe(1);
  expect(menuStep('ArrowUp', 0, 3)).toBe(2);
  expect(menuStep('Home', 2, 3)).toBe(0);
  expect(menuStep('End', 0, 3)).toBe(2);
});

it('starts at an end when no item has the focus, and leaves other keys alone', () => {
  expect(menuStep('ArrowDown', -1, 3)).toBe(0);
  expect(menuStep('ArrowUp', -1, 3)).toBe(2);
  expect(menuStep('Enter', 1, 3)).toBeNull();
});
