import { expect, it } from 'vitest';
import { lightAt } from './pointerLight';

const box = { left: 100, top: 50, width: 200, height: 100 };

it('puts the light where the pointer is, and turns toward it', () => {
  expect(lightAt(box, 100, 50)).toEqual({
    '--light-x': '0.0%',
    '--light-y': '0.0%',
    '--turn-x': '-1.00',
    '--turn-y': '-1.00',
  });
  expect(lightAt(box, 250, 100)).toMatchObject({ '--light-x': '75.0%', '--turn-x': '0.50' });
});

it('keeps to the picture when the pointer is on the caption below it', () => {
  expect(lightAt(box, 200, 900)).toMatchObject({ '--light-y': '100.0%', '--turn-y': '1.00' });
});

it('falls on the middle of a box with no size', () => {
  expect(lightAt({ ...box, width: 0, height: 0 }, 5, 5)).toMatchObject({ '--light-x': '50.0%' });
});
