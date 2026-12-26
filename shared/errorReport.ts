import { isObject } from './parse.ts';

/**
 * An error the site met on a visitor's device: what the site sends and the Worker accepts. Nothing
 * about the visitor: no account, no address, no words of theirs. The same checks run on both ends.
 */
export interface ErrorReport {
  /** The error's kind and message, cleaned (`cleanMessage`). */
  message: string;
  /** The site's own file it came from, and the line and column in it. */
  file: string;
  at: string;
  /** The first part of the address and nothing else of it, so no player and no code. */
  screen: string;
  version: string;
  /** The browser, its major version and the system: "Chrome 140 · Android". */
  browser: string;
  /** The whole screen fell, and the visitor saw the error page. */
  crash: boolean;
}

/** One error as the admin sees it: the same one from any device is counted, not repeated. */
export interface DeviceError extends Omit<ErrorReport, 'browser'> {
  id: number;
  /** The browsers it was met in, parted by commas. */
  browsers: string;
  /** Each device sends an error once per version, so this counts devices. */
  devices: number;
  lastAt: number;
}

export const ERROR_BODY_MAX = 2048;
export const ERROR_MESSAGE_MAX = 200;
/** Errors from one internet address an hour, and from everyone a day. */
export const ERRORS_PER_HOUR = 20;
export const ERRORS_PER_DAY = 500;
/** An error is kept this long from the first time it was met. */
export const DEVICE_ERROR_DAYS = 90;
/** The newest errors the admin is shown. */
export const DEVICE_ERRORS_SHOWN = 200;
/** The text of an error's browsers grows no longer than this, and one more. */
export const ERROR_BROWSERS_MAX = 300;

/**
 * An error's message without anything that may be a person's: browsers quote the text they
 * failed on, so quoted text goes unless it is a plain name of the code's, and so do
 * addresses, long numbers and codes, and any Hebrew. What is left also groups better.
 */
export function cleanMessage(raw: string): string {
  return raw
    .slice(0, 2_000)
    .replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
    .replace(/"[^"]*"?|`[^`]*`?|“[^”]*”?/g, '…')
    .replace(/(?<![A-Za-z])'([^']*)'/g, (all, name: string) =>
      /^[A-Za-z_$][\w$.]{0,40}$/.test(name) ? all : '…',
    )
    .replace(/[a-z][a-z-]*:\/\/\S+/gi, '…')
    .replace(/\S+@\S+/g, '…')
    .replace(/[\w-]{32,}/g, '…')
    .replace(/\d{5,}/g, '#')
    .replace(/[^\x20-\x7E…]+/g, '…')
    .replace(/…(\s*…)+/g, '…')
    .trim()
    .slice(0, ERROR_MESSAGE_MAX);
}

/** The exact form of every text but the message. */
const FORMS = {
  file: /^[\w.-]{1,80}\.js$/,
  at: /^\d{1,7}:\d{1,7}$/,
  screen: /^[a-z][a-z-]{0,31}$/,
  version: /^\d{1,4}\.\d{1,4}\.\d{1,4}$/,
  browser:
    /^(Chrome|Edge|Firefox|Opera|Safari|Samsung|Other)( \d{1,4})? · (Android|iOS|Windows|Mac|Linux|Other)$/,
};
const has = (form: keyof typeof FORMS, v: unknown): v is string =>
  typeof v === 'string' && FORMS[form].test(v);
const FIELDS = 7;

/** An error from a request's body, cleaned again whatever the sender did, or undefined. */
export function parseErrorReport(raw: unknown): ErrorReport | undefined {
  if (!isObject(raw) || Object.keys(raw).length !== FIELDS) return undefined;
  const { message, file, at, screen, version, browser, crash } = raw;
  if (
    typeof message !== 'string' ||
    message.length > ERROR_MESSAGE_MAX ||
    !has('file', file) ||
    !has('at', at) ||
    !has('screen', screen) ||
    !has('version', version) ||
    !has('browser', browser) ||
    typeof crash !== 'boolean'
  )
    return undefined;
  const clean = cleanMessage(message);
  return clean ? { message: clean, file, at, screen, version, browser, crash } : undefined;
}

const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;

/** An error in the Worker's answer to an admin; throws on anything else. */
export function parseDeviceError(raw: unknown): DeviceError {
  if (isObject(raw)) {
    const { id, message, file, at, screen, version, browsers, crash, devices, lastAt } = raw;
    if (
      isCount(id) &&
      typeof message === 'string' &&
      has('file', file) &&
      has('at', at) &&
      has('screen', screen) &&
      has('version', version) &&
      typeof browsers === 'string' &&
      typeof crash === 'boolean' &&
      isCount(devices) &&
      isCount(lastAt)
    )
      return { id, message, file, at, screen, version, browsers, crash, devices, lastAt };
  }
  throw new Error('Invalid error of a device');
}
