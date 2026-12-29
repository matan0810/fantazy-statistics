import { SAVED } from '../saved';
import { keep, load } from '../storage';
import {
  errorKey,
  errorReport,
  ERRORS_PER_DEVICE,
  parseSent,
  type SentErrors,
} from './errorReport';
import { tell } from './tell';

/**
 * Sends an error the site met, if it is the site's, once per version from this device: one that
 * cannot keep what it sent would send it at every visit, and sends nothing.
 */
export async function reportError(error: unknown, crash: boolean): Promise<void> {
  if (!navigator.onLine) return;
  const version = __APP_VERSION__;
  const report = errorReport(error, crash, {
    hash: window.location.hash,
    scripts: new URL(`${import.meta.env.BASE_URL}assets/`, window.location.origin).href,
    version,
    userAgent: navigator.userAgent,
    translated: /\btranslated-(ltr|rtl)\b/.test(document.documentElement.className),
  });
  if (!report) return;
  const none: SentErrors = { version, sent: [] };
  const { sent } = load(SAVED.errorsSent, none, (raw) => parseSent(raw, version));
  const key = errorKey(report);
  if (sent.includes(key) || sent.length >= ERRORS_PER_DEVICE) return;
  if (keep(SAVED.errorsSent, { version, sent: [...sent, key] })) await tell('/errors', report);
}
