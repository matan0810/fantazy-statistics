import type { Me } from '../../shared/account';
import { read, readToken } from './token';

/**
 * What the last sign-in on this device was, so the menu shows each person their own pages and
 * a visitor none. It only decides what is shown: the server asks who it is every time.
 */
export type Role = 'admin' | 'manager' | 'player' | 'none';
const ROLE_KEY = 'hall-of-fame:role';
const ROLE = /^(?:admin|manager|player|none)$/;

const isRole = (v: string): v is Role => ROLE.test(v);

export const roleOf = (me: Me): Role =>
  me.admin ? 'admin' : me.manager ? 'manager' : me.player === null ? 'none' : 'player';

/** Whoever signed in before roles were kept is shown everything, until the server says. */
export function readRole(): Role {
  const saved = read(ROLE_KEY, ROLE);
  if (saved !== null && isRole(saved)) return saved;
  return readToken() ? 'admin' : 'none';
}

export function rememberRole(me: Me) {
  try {
    localStorage.setItem(ROLE_KEY, JSON.stringify(roleOf(me)));
  } catch {
    // Not kept: the pages still open by their addresses, and from About.
  }
}

export function forgetRole() {
  try {
    localStorage.removeItem(ROLE_KEY);
  } catch {
    // Nothing could be stored, so there is nothing to forget.
  }
}
