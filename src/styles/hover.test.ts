import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const root = new URL('../', import.meta.url);
const sheets = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) =>
  f.endsWith('.css'),
);

it('nothing stays lit after a tap: every :hover is for screens with a pointer', () => {
  expect(sheets.length).toBeGreaterThan(20);
  for (const file of sheets) {
    const css = readFileSync(new URL(file, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rest = css.replace(/@media \(hover: hover\) \{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '');
    expect(rest, file).not.toContain(':hover');
  }
});
