import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';

// The types know nothing of the names in a stylesheet, so a misspelt class would only look wrong.
const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).map((f) => join('src', f));
const read = (path: string) => readFileSync(path, 'utf8');

const users = files
  .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
  .flatMap((file) => {
    const code = read(file);
    return [...code.matchAll(/import (\w+) from '([^']+\.module\.css)'/g)].map(
      ([, name = '', path = '']) => ({
        sheet: normalize(join(dirname(file), path)),
        classes: [...code.matchAll(new RegExp(`\\b${name}\\.(\\w+)`, 'g'))].map((m) => m[1]),
        /** Picked by a value, as a button's look is: which ones cannot be told from here. */
        open: new RegExp(`\\b${name}\\[`).test(code),
      }),
    );
  });

describe.each(files.filter((file) => file.endsWith('.module.css')))('%s', (sheet) => {
  const rules = read(sheet)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{[^{}]*\}/g, '{}');
  const defined = new Set([...rules.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
  const own = users.filter((user) => user.sheet === sheet);
  const used = new Set(own.flatMap((user) => user.classes));

  it('has every class that is asked of it', () => {
    expect([...used].filter((name) => !defined.has(name))).toEqual([]);
  });

  if (!own.some((user) => user.open))
    it('has no class that nothing wears', () => {
      expect([...defined].filter((name) => !used.has(name))).toEqual([]);
    });
});
