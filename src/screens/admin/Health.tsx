import { DEVICE_ERROR_DAYS } from '../../../shared/errorReport';
import { ERROR_DAYS, FREE, type SiteOverview } from '../../../shared/site';
import { useI18n } from '../../i18n/context';
import type { Run } from '../../hooks/useSite';
import { DeviceErrors } from './DeviceErrors';
import { Facts } from './Facts';
import { momentOf } from './moment';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  site: SiteOverview;
  busy: boolean;
  run: Run;
}

/** What runs and since when, how full the database is, and what failed, on the server and on devices. */
export function Health({ token, site, busy, run }: Props) {
  const { t, language } = useI18n();
  const { version, deployedAt, bytes, errors, deviceErrors } = site;
  const number = (n: number, options: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(language, { maximumFractionDigits: 1, ...options }).format(n);
  const since = (v: string, at: number) => `${v} · ${momentOf(language, at)}`;
  return (
    <section className={styles.block} aria-labelledby="health">
      <h2 id="health">{t.admin.health}</h2>
      <Facts
        rows={[
          [t.admin.siteVersion, since(__APP_VERSION__, __BUILT_AT__)],
          [
            t.admin.serverVersion,
            version && deployedAt ? since(version, deployedAt) : t.admin.unknown,
          ],
          [
            t.admin.database,
            bytes === null
              ? t.admin.unknown
              : t.admin.used(
                  number(bytes / 1e6, {}),
                  number(bytes / FREE.databaseBytes, { style: 'percent' }),
                ),
          ],
          ...(errors.length ? [] : [[t.admin.serverErrors, t.admin.noErrors(ERROR_DAYS)] as const]),
          [
            t.admin.deviceErrors,
            deviceErrors.length ? String(deviceErrors.length) : t.admin.noErrors(DEVICE_ERROR_DAYS),
          ],
        ]}
      />
      {errors.length > 0 && (
        <>
          <h3 id="errors" className={styles.under}>
            {t.admin.serverErrors}
          </h3>
          <ul className={styles.log} aria-labelledby="errors">
            {errors.map(({ path, kind, count, lastAt }) => (
              <li key={`${path} ${kind}`}>
                <span>
                  <bdi dir="ltr">
                    {path} · {kind}
                  </bdi>
                  <time dateTime={new Date(lastAt).toISOString()}>
                    {momentOf(language, lastAt)}
                  </time>
                </span>
                <span className="num">×{count}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {deviceErrors.length > 0 && (
        <DeviceErrors token={token} errors={deviceErrors} busy={busy} run={run} />
      )}
    </section>
  );
}
