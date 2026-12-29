import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { LIMITER_SECONDS, PER_MINUTE } from './limits';

it('are the limits that are deployed', () => {
  // wrangler.jsonc has comments on lines of their own, and commas after the last item.
  const config: unknown = JSON.parse(
    readFileSync('worker/wrangler.jsonc', 'utf8')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/,(\s*[\]}])/g, '$1'),
  );
  const expected = Object.entries(PER_MINUTE).map(([name, limit]) => ({
    name,
    simple: { limit, period: LIMITER_SECONDS },
  }));
  expect(config).toMatchObject({ ratelimits: expected });
  // Two with one number would share their count.
  const numbers = [...JSON.stringify(config).matchAll(/"namespace_id":"(\d+)"/g)].map((m) => m[1]);
  expect(new Set(numbers).size).toBe(expected.length);
});
