import { isObject } from './parse.ts';

/** What the site and the server agree on about signing in (admins and players; visitors never do). */

/** A 256-bit token, as base64url: a session, a sign-in's state, a one-time code. */
export const TOKEN = /^[\w-]{43}$/;

/** The secret a browser keeps while it signs in, and that secret's SHA-256, in hex. */
export const DEVICE_SECRET = /^[0-9a-f]{64}$/;

/** Why a sign-in came back with no code. */
export const SIGN_IN_ERRORS = ['unavailable', 'paused', 'expired', 'cancelled', 'failed'] as const;
export type SignInError = (typeof SIGN_IN_ERRORS)[number];
export const isSignInError = (v: unknown): v is SignInError =>
  SIGN_IN_ERRORS.some((error) => error === v);

/**
 * How a person tells the owner which account is theirs: the first 12 hex digits of its stored
 * id, itself a keyed hash. It opens nothing. `ADMIN_USERS` lists the admins by it.
 */
export const ACCOUNT_CODE = /^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/;

export const accountCode = (user: string): string =>
  [user.slice(0, 4), user.slice(4, 8), user.slice(8, 12)].join('-');

export interface Me {
  code: string;
  admin: boolean;
  /** The player the account is connected to. */
  player: number | null;
  /** Whether that player manages the players: all but the results, and naming managers. */
  manager: boolean;
}

export function parseMe(raw: unknown): Me {
  if (!isObject(raw) || typeof raw.code !== 'string' || !ACCOUNT_CODE.test(raw.code))
    throw new Error('Invalid account');
  const player = typeof raw.player === 'number' ? raw.player : null;
  const manager = player !== null && raw.manager === true;
  return { code: raw.code, admin: raw.admin === true, player, manager };
}

/** An account nobody uses for this many years is deleted, never a site admin's; the settings say so. */
export const IDLE_YEARS = 8;
