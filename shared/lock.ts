/**
 * Seasons of the past are locked for good. A new one stays open for a while, for a typo or a late
 * screenshot, and then locks by itself. What may still be corrected in a locked one, and how,
 * is in correction.ts.
 */
export const NEW_OPEN_MS = 14 * 24 * 60 * 60 * 1000;

/** How long after signing in with Google one correction may be made. It is good for one. */
export const CONFIRM_MS = 10 * 60 * 1000;

/** How long a correction to a locked season may be taken back. */
export const TAKE_BACK_MS = 24 * 60 * 60 * 1000;
