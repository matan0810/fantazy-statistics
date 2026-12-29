/**
 * Prepares a release: bumps the version in package.json and package-lock.json and turns
 * the Unreleased notes in CHANGELOG.md into a section dated today.
 *
 *   npm run bump -- patch|minor|major
 */
import { writeFileSync } from 'node:fs';
import { applyRelease, nextVersion, type Bump } from './changelog.ts';
import { fileOf, objectIn, readJson, readText, textIn } from './project.ts';

const BUMPS: readonly Bump[] = ['patch', 'minor', 'major'];
const isBump = (v: unknown): v is Bump => BUMPS.some((option) => option === v);
const bump = process.argv[2];
if (!isBump(bump)) throw new Error(`Usage: npm run bump -- ${BUMPS.join('|')}`);

const pkg = objectIn(readJson('package.json'), 'package.json');
const lock = objectIn(readJson('package-lock.json'), 'package-lock.json');
const packages = objectIn(lock.packages, 'package-lock.json, packages');
const rootPackage = objectIn(packages[''], 'package-lock.json, packages[""]');
const version = nextVersion(textIn(pkg, 'version', 'package.json'), bump);
const today = new Date().toISOString().slice(0, 10);

const changelog = applyRelease(readText('CHANGELOG.md'), version, today);
for (const versioned of [pkg, lock, rootPackage]) versioned.version = version;

// All is checked by now, so the three are written together or not at all.
const writeJson = (path: string, data: unknown) =>
  writeFileSync(fileOf(path), `${JSON.stringify(data, null, 2)}\n`);
writeFileSync(fileOf('CHANGELOG.md'), changelog);
writeJson('package.json', pkg);
writeJson('package-lock.json', lock);
console.log(`Version ${version}, dated ${today}. Commit it as "Release v${version}".`);
