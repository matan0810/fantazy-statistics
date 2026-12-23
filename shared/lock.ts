import { cleanText } from './seasonDoc.ts';

/**
 * Seasons of the past are locked. A new one stays open for a while, for a typo or a late
 * screenshot, and then locks by itself; opening a locked one is an exception, for a short time.
 */
export const NEW_OPEN_MS = 14 * 24 * 60 * 60 * 1000;
export const UNLOCK_MS = 60 * 60 * 1000;

export const REASON = { min: 3, max: 120 };

/** Why a locked season is opened, cleaned; undefined when it says nothing or too much. */
export function readReason(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const reason = cleanText(raw);
  return reason.length >= REASON.min && reason.length <= REASON.max ? reason : undefined;
}
