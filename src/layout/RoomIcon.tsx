import type { ReactNode } from 'react';
import type { Room } from '../domain/routes';
import styles from './RoomIcon.module.css';

/**
 * Each room's sign, on a 24-unit grid. `body` is outlined, and filled in the room the reader is
 * in; `cut` is drawn on it, and carved out of it when it is filled.
 */
const DRAWINGS: Record<Room, ReactNode> = {
  // A house.
  home: (
    <>
      <path className={styles.body} d="M3.5 11 12 3.7 20.5 11 V20.3H3.5Z" />
      <path className={styles.cut} d="M9.6 20.3V14h4.8v6.3" />
    </>
  ),
  // A calendar with the day of the final marked.
  seasons: (
    <>
      <rect className={styles.body} x="3.5" y="5" width="17" height="15.5" rx="1.5" />
      <path d="M8 2.8V5M16 2.8V5" />
      <path className={styles.cut} d="M3.5 9.3h17" />
      <path
        className={styles.star}
        d="m12 11 1.18 2.38 2.62.38-1.9 1.85.45 2.61L12 16.99l-2.35 1.23.45-2.61-1.9-1.85 2.62-.38Z"
      />
    </>
  ),
  // A person on a medal, as every player has one.
  players: (
    <>
      <circle className={styles.body} cx="12" cy="12" r="9.2" />
      <circle className={styles.cut} cx="12" cy="9.6" r="3" />
      <path className={styles.cut} d="M6.3 18.5c.6-3.2 2.8-4.7 5.7-4.7s5.1 1.5 5.7 4.7" />
    </>
  ),
  // The cup.
  records: (
    <>
      <path d="M7 5.2H3.6c0 3.7 1.5 5.8 4.3 6.1M17 5.2h3.4c0 3.7-1.5 5.8-4.3 6.1" />
      <path className={styles.body} d="M7 3.2h10v5.6c0 3.3-2 5.4-5 5.4s-5-2.1-5-5.4z" />
      <path d="M12 14.2v3.3" />
      <path className={styles.body} d="M8.3 17.5h7.4l.9 3.3H7.4z" />
    </>
  ),
};

/** The sign of a room, above its name in the phone's bar. */
export function RoomIcon({ room }: { room: Room }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      {DRAWINGS[room]}
    </svg>
  );
}
