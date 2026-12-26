import { expect, it } from 'vitest';
import { asksNotToCount, parseCounted } from './counted';

it("reads what was counted today, and nothing of another day's or a bad copy", () => {
  const uses = (raw: unknown) => parseCounted(raw, '2026-12-23')?.uses;
  expect(uses({ day: '2026-12-23', uses: ['visit', 'x', 5] })).toEqual(['visit']);
  for (const bad of [
    { day: '2026-12-22', uses: ['visit'] },
    { day: '2026-12-23', uses: 'visit' },
    [],
    null,
  ])
    expect(uses(bad)).toBeUndefined();
});

it('counts nothing for a browser that asks not to be followed', () => {
  expect(asksNotToCount({ globalPrivacyControl: true })).toBe(true);
  expect(asksNotToCount({ doNotTrack: '1' })).toBe(true);
  expect(asksNotToCount({ doNotTrack: null })).toBe(false);
});
