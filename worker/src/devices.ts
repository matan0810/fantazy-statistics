import {
  DEVICE_ERRORS_SHOWN,
  ERROR_BODY_MAX,
  ERROR_BROWSERS_MAX,
  ERRORS_PER_DAY,
  ERRORS_PER_HOUR,
  parseErrorReport,
  type DeviceError,
} from '../../shared/errorReport';
import {
  dayOfUse,
  MONTH_DAYS,
  parseUses,
  USE_BODY_MAX,
  USES_PER_DAY,
  USES_PER_HOUR,
  WEEK_DAYS,
  type Use,
  type UseSums,
} from '../../shared/usage';
import type { Env } from './env';
import { HttpError, noContent, readJson } from './http';
import { address, hit } from './rate';
import { all, int, text } from './sql';

/**
 * What visitors' devices tell of themselves: the errors they met and that they came. Neither call
 * looks at a session, so nothing ties what is kept to an account; both are limited by address and for everyone together.
 */

const HOUR = 60 * 60;
const DAY_MS = 24 * HOUR * 1000;

/** POST /errors: the same error in the same version is one row, however many devices meet it. */
export async function addDeviceError(request: Request, env: Env): Promise<Response> {
  const now = Date.now();
  await hit(env, 'error', address(request), ERRORS_PER_HOUR, HOUR, now);
  await hit(env, 'errors', 'everyone', ERRORS_PER_DAY, 24 * HOUR, now);
  const error = parseErrorReport(await readJson(request, ERROR_BODY_MAX));
  if (!error) throw new HttpError(400, 'Not an error');
  const { version, message, file, at, screen, browser, crash } = error;
  await env.DB.prepare(
    `INSERT INTO device_errors
       (version, message, file, at, screen, browsers, crash, devices, first_at, last_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8, ?8)
     ON CONFLICT (version, message, file) DO UPDATE SET
       devices = devices + 1,
       last_at = excluded.last_at,
       crash = max(crash, excluded.crash),
       browsers = CASE
         WHEN instr(', ' || browsers || ', ', ', ' || excluded.browsers || ', ') > 0
           OR length(browsers) > ${ERROR_BROWSERS_MAX}
         THEN browsers
         ELSE browsers || ', ' || excluded.browsers END`,
  )
    .bind(version, message, file, at, screen, browser, crash ? 1 : 0, now)
    .run();
  return noContent();
}

/** POST /uses: what a device did today for the first time, added to the day's sums. */
export async function countUses(request: Request, env: Env): Promise<Response> {
  const now = Date.now();
  await hit(env, 'use', address(request), USES_PER_HOUR, HOUR, now);
  await hit(env, 'uses', 'everyone', USES_PER_DAY, 24 * HOUR, now);
  const uses = parseUses(await readJson(request, USE_BODY_MAX));
  if (!uses) throw new HttpError(400, 'Not a use');
  await env.DB.batch(
    uses.map((event) =>
      env.DB.prepare(
        `INSERT INTO uses (day, event, devices) VALUES (?1, ?2, 1)
         ON CONFLICT (day, event) DO UPDATE SET devices = devices + 1`,
      ).bind(dayOfUse(now), event),
    ),
  );
  return noContent();
}

/** The errors of devices for an admin, the last met first. */
export const deviceErrors = async (env: Env): Promise<DeviceError[]> =>
  (
    await all(
      env.DB.prepare('SELECT * FROM device_errors ORDER BY last_at DESC, id DESC LIMIT ?1').bind(
        DEVICE_ERRORS_SHOWN,
      ),
    )
  ).map((row) => ({
    id: int(row, 'id'),
    version: text(row, 'version'),
    message: text(row, 'message'),
    file: text(row, 'file'),
    at: text(row, 'at'),
    screen: text(row, 'screen'),
    browsers: text(row, 'browsers'),
    crash: int(row, 'crash') === 1,
    devices: int(row, 'devices'),
    lastAt: int(row, 'last_at'),
  }));

/** The sums for an admin: the last week and the last month, today in both. */
export async function sumsOfUse(env: Env, now = Date.now()): Promise<Record<Use, UseSums>> {
  const since = (days: number) => dayOfUse(now - (days - 1) * DAY_MS);
  const found = await all(
    env.DB.prepare(
      `SELECT event, sum(CASE WHEN day >= ?1 THEN devices ELSE 0 END) AS week,
              sum(devices) AS month
       FROM uses WHERE day >= ?2 GROUP BY event`,
    ).bind(since(WEEK_DAYS), since(MONTH_DAYS)),
  );
  const sums = (use: Use): UseSums => {
    const row = found.find((r) => r.event === use);
    return { week: row ? int(row, 'week') : 0, month: row ? int(row, 'month') : 0 };
  };
  return { visit: sums('visit'), account: sums('account') };
}
