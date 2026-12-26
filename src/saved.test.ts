import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SAVED } from './saved';

it("starts every saved name with the repository's name, once each", () => {
  const { name }: { name: string } = JSON.parse(readFileSync('package.json', 'utf8'));
  const names = Object.values(SAVED);
  for (const saved of names) expect(saved.startsWith(`${name}:`), saved).toBe(true);
  expect(new Set(names).size).toBe(names.length);
});

it('is the only place that names them', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.tsx?$/.test(file) && !file.startsWith('saved.'),
  );
  const own = files.filter((file) =>
    /['"`](?:hall-of-fame|fantazy-statistics):/.test(readFileSync(`src/${file}`, 'utf8')),
  );
  expect(own).toEqual([]);
});
