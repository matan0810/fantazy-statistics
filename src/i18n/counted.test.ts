import { describe, expect, it } from 'vitest';
import { countedText } from './counted';
import { STRINGS } from './strings';

describe('the competitions counted, in words', () => {
  it.each([
    [['ucl', 'world-cup', 'euro', 'ligat-haal'], 'הכול'],
    [['euro', 'world-cup', 'ucl'], 'אלופות · מונדיאל · יורו'],
    [['euro', 'ucl'], 'אלופות · יורו'],
    [['ligat-haal'], 'ליגת העל'],
    [[], 'לא נבחרו'],
  ] as const)('%j', (active, text) => {
    expect(countedText(active, STRINGS.he)).toBe(text);
  });
});
