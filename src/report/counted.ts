import { isObject } from '../../shared/parse';
import { isUse, type Use } from '../../shared/usage';

/** What this device already counted today. */
export interface Counted {
  day: string;
  uses: Use[];
}

/** What was saved today; another day's, or anything else, is nothing counted. */
export const parseCounted = (raw: unknown, day: string): Counted | undefined =>
  isObject(raw) && raw.day === day && Array.isArray(raw.uses)
    ? { day, uses: raw.uses.filter(isUse) }
    : undefined;

/** Whether the browser asks sites not to follow its user: then nothing is counted. */
export const asksNotToCount = (browser: object): boolean =>
  Reflect.get(browser, 'globalPrivacyControl') === true ||
  Reflect.get(browser, 'doNotTrack') === '1';
