import { describe, expect, it } from 'vitest';
import { byHue } from './colours';

describe('colours in order', () => {
  it('run from red through green and blue, with greys at the end', () => {
    expect(byHue(['#c3cad4', '#1c4cf4', '#40b810', '#f41028'])).toEqual([
      '#f41028',
      '#40b810',
      '#1c4cf4',
      '#c3cad4',
    ]);
  });
});
