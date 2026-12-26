import { DEVICE_ERRORS_SHOWN, parseDeviceError, type DeviceError } from './errorReport.ts';
import { isObject } from './parse.ts';
import { cleanText } from './seasonDoc.ts';
import { parseUseSums, type Use, type UseSums } from './usage.ts';

/** What an admin says to everyone, and what they see of the site as a whole. */

/** Read at a glance: one line, or two on a phone. */
export const MESSAGE_MAX = 120;
/** How long a message can stay, in days. */
export const MESSAGE_DAYS = [1, 3, 7, 30] as const;
export type MessageDays = (typeof MESSAGE_DAYS)[number];

export interface SiteMessage {
  he: string;
  /** Null when there is none in English: everyone then reads the Hebrew one. */
  en: string | null;
}

const isLine = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= MESSAGE_MAX && cleanText(v) === v;

/** The message, null for none, undefined for anything that is not one. */
export function parseMessage(raw: unknown): SiteMessage | null | undefined {
  if (raw === null) return null;
  if (!isObject(raw) || !isLine(raw.he) || !(raw.en === null || isLine(raw.en))) return undefined;
  return { he: raw.he, en: raw.en };
}

export const isMessageDays = (v: unknown): v is MessageDays => MESSAGE_DAYS.some((n) => n === v);

/** What can be done to the site itself, as the log names it. */
export const SITE_ACTS = ['message', 'message-down', 'stop', 'resume', 'error-done'] as const;
export type SiteAct = (typeof SITE_ACTS)[number];

/** What can be done to a player, or to the link for everyone, as the log names it. */
export const PLAYER_ACTS = [
  'player-new',
  'player-delete',
  'invite',
  'join',
  'disconnect',
  'manager',
  'manager-end',
  'group',
  'group-closed',
] as const;
export type PlayerAct = (typeof PLAYER_ACTS)[number];

export type Act = SiteAct | PlayerAct;
export const isAct = (v: unknown): v is Act =>
  SITE_ACTS.some((act) => act === v) || PLAYER_ACTS.some((act) => act === v);

/**
 * What Cloudflare's free plan allows the whole account (its "Limits" pages, read 2026-12-24).
 * Past a day's numbers it refuses until midnight UTC.
 */
export const FREE = {
  requestsPerDay: 100_000,
  rowsReadPerDay: 5_000_000,
  rowsWrittenPerDay: 100_000,
  databaseBytes: 500_000_000,
} as const;

/** A failure of the server: the address's shape and the kind of error, never who met it. */
export interface ServerError {
  path: string;
  kind: string;
  count: number;
  lastAt: number;
}
export const ERRORS_SHOWN = 20;
/** One not seen for this long is deleted. */
export const ERROR_DAYS = 90;

/** The site as a whole: totals only, never a name. */
export interface SiteOverview {
  message: (SiteMessage & { until: number }) | null;
  /** Signing in is stopped, for all but the admins. */
  paused: boolean;
  accounts: number;
  /** Players connected to an account. */
  connected: number;
  /** Null where the server cannot tell. */
  bytes: number | null;
  /** Null for a server that was not deployed (a local run). */
  version: string | null;
  deployedAt: number | null;
  errors: ServerError[];
  /** Errors on visitors' devices. */
  deviceErrors: DeviceError[];
  /** Devices, each once a day. */
  uses: Record<Use, UseSums>;
}

const isCount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

function parseError(raw: unknown): ServerError {
  if (
    !isObject(raw) ||
    typeof raw.path !== 'string' ||
    typeof raw.kind !== 'string' ||
    !isCount(raw.count) ||
    !isCount(raw.lastAt)
  )
    throw new Error('Invalid server error');
  return { path: raw.path, kind: raw.kind, count: raw.count, lastAt: raw.lastAt };
}

/** The server's answer to an admin, checked; throws on anything else. */
export function parseSiteOverview(raw: unknown): SiteOverview {
  if (!isObject(raw)) throw new Error('Invalid overview');
  const { accounts, connected, bytes, version, deployedAt, errors, deviceErrors } = raw;
  const said = parseMessage(raw.message);
  const until = isObject(raw.message) ? raw.message.until : null;
  if (
    said === undefined ||
    !isCount(accounts) ||
    !isCount(connected) ||
    !Array.isArray(errors) ||
    !Array.isArray(deviceErrors)
  )
    throw new Error('Invalid overview');
  return {
    message: said && isCount(until) ? { ...said, until } : null,
    paused: raw.paused === true,
    accounts,
    connected,
    bytes: isCount(bytes) ? bytes : null,
    version: typeof version === 'string' && /^\d+\.\d+\.\d+$/.test(version) ? version : null,
    deployedAt: isCount(deployedAt) ? deployedAt : null,
    errors: errors.slice(0, ERRORS_SHOWN).map(parseError),
    deviceErrors: deviceErrors.slice(0, DEVICE_ERRORS_SHOWN).map(parseDeviceError),
    uses: parseUseSums(raw.uses),
  };
}
