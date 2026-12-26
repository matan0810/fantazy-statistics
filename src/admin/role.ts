import { useSyncExternalStore } from 'react';
import type { Me } from '../../shared/account';
import { read, readToken } from './token';
import { SAVED } from '../saved';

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

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const OUT = 'out';
const snapshot = () => (readToken() ? (read(SAVED.role, ROLE) ?? '') : OUT);

/** Who is signed in on this device; follows signing in and out. */
export function useWho(): Who {
  const saved = useSyncExternalStore(subscribe, snapshot, () => OUT);
  return whoFrom(saved, saved !== OUT);
}

export function rememberRole(me: Me) {
  try {
    localStorage.setItem(SAVED.role, JSON.stringify(`${roleOf(me)}:${me.player ?? ''}`));
  } catch {
    // Not kept: the pages still open by their addresses.
  }
  changed();
}

export function forgetRole() {
  try {
    localStorage.removeItem(SAVED.role);
  } catch {
    // Nothing could be stored, so there is nothing to forget.
  }
  changed();
}
