import { useSyncExternalStore } from 'react';
import type { Me } from '../../shared/account';
import { SAVED } from '../saved';
import { signal } from '../signal';
import { drop, keep } from '../storage';
import { readText, readToken } from './token';

/**
 * Who the last sign-in on this device was, so the header shows each person their own medal and
 * pages, and a visitor the way in. It only decides what is shown: the server asks who it is every
 * time.
 */
export type Role = 'admin' | 'manager' | 'player' | 'none';
export interface Who {
  signedIn: boolean;
  role: Role;
  /** Their player; null when there is none, undefined when it was never kept on this device. */
  player: number | null | undefined;
}
// Before the player was kept too, this was the role alone.
const ROLE = /^(admin|manager|player|none)(?::(\d{0,4}))?$/;

const isRole = (v: string | undefined): v is Role =>
  v === 'admin' || v === 'manager' || v === 'player' || v === 'none';

export const roleOf = (me: Me): Role =>
  me.admin ? 'admin' : me.manager ? 'manager' : me.player === null ? 'none' : 'player';

/** Whoever signed in before roles were kept is shown everything, until the server says. */
export function whoFrom(saved: string | null, signedIn: boolean): Who {
  if (!signedIn) return { signedIn, role: 'none', player: null };
  const [, role, player] = ROLE.exec(saved ?? '') ?? [];
  if (!isRole(role)) return { signedIn, role: 'admin', player: undefined };
  return {
    signedIn,
    role,
    player: player === undefined ? undefined : player === '' ? null : Number(player),
  };
}

const changed = signal();
const OUT = 'out';
const snapshot = () => (readToken() ? (readText(SAVED.role, ROLE) ?? '') : OUT);

/** Who is signed in on this device; follows signing in and out. */
export function useWho(): Who {
  const saved = useSyncExternalStore(changed.subscribe, snapshot, () => OUT);
  return whoFrom(saved, saved !== OUT);
}

export function rememberRole(me: Me) {
  // Where it cannot be kept, the pages still open by their addresses.
  keep(SAVED.role, `${roleOf(me)}:${me.player ?? ''}`);
  changed.tell();
}

/** Nobody is signed in on this device any more. */
export function forgetAccount() {
  drop(SAVED.account);
  drop(SAVED.role);
  changed.tell();
}
