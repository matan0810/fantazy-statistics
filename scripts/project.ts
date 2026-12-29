/**
 * The project's own files, for its scripts, its build and their tests. A fact that is not where it
 * should be is an error that names the file, never a guess.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isObject, type Json } from '../shared/parse.ts';

/** A file by its path from the top of the repository. */
export const fileOf = (path: string) => new URL(`../${path}`, import.meta.url);

export const readText = (path: string): string => readFileSync(fileOf(path), 'utf8');

export const readJson = (path: string): unknown => JSON.parse(readText(path));

export function objectIn(value: unknown, where: string): Json {
  if (!isObject(value)) throw new Error(`${where}: expected an object`);
  return value;
}

export function textIn(object: Json, key: string, where: string): string {
  const value = object[key];
  if (typeof value !== 'string' || !value) throw new Error(`${where}: expected "${key}"`);
  return value;
}

/** What `package.json` says of the project: its name, its version and where it lives. */
export function project() {
  const where = 'package.json';
  const pkg = objectIn(readJson(where), where);
  const homepage = textIn(pkg, 'homepage', where);
  if (!/^https:\/\/[^\s"<>]+[^/]$/.test(homepage))
    throw new Error(`${where}: homepage must be an https address with no slash at its end`);
  return {
    name: textIn(pkg, 'name', where),
    version: textIn(pkg, 'version', where),
    homepage,
    api: textIn(pkg, 'api', where),
  };
}

export interface PastRelease {
  version: string;
  commit: string;
}

/** The releases from before the Deploy workflow made them, the oldest first. */
export function pastReleases(): PastRelease[] {
  const where = 'scripts/release-history.json';
  const history = readJson(where);
  if (!Array.isArray(history)) throw new Error(`${where}: expected a list`);
  return history.map((item) => {
    const release = objectIn(item, where);
    return {
      version: textIn(release, 'version', where),
      commit: textIn(release, 'commit', where),
    };
  });
}

/** Whether a module is the script that was run, and not one that a test reads. */
export const isMain = (url: string) =>
  process.argv[1] !== undefined && url === pathToFileURL(process.argv[1]).href;
