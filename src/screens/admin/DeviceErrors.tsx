import { useState } from 'react';
import type { DeviceError } from '../../../shared/errorReport';
import { settleError } from '../../admin/api';
import type { Run } from '../../hooks/useSite';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { errorText } from './errorText';
import { momentOf } from './moment';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  errors: DeviceError[];
  busy: boolean;
  run: Run;
}

/** The errors the site met on visitors' devices, opened by a button, each until it is dealt with. */
export function DeviceErrors({ token, errors, busy, run }: Props) {
  const { t, language } = useI18n();
  const [shown, setShown] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  if (!shown) return <Button onClick={() => setShown(true)}>{t.admin.errorsShow}</Button>;
  return (
    <>
      <h3 id="device-errors" className={styles.under}>
        {t.admin.deviceErrors}
      </h3>
      {problem !== null && <p role="alert">{errorText(t, problem)}</p>}
      <ul className={styles.log} aria-labelledby="device-errors">
        {errors.map((e) => (
          <li key={e.id}>
            <span className={styles.wrap}>
              <bdi dir="ltr">{e.message}</bdi>
              <small>
                {t.admin.metOn(e.devices)}
                {e.crash && ` · ${t.admin.fell}`} · <bdi dir="ltr">{e.browsers}</bdi>
              </small>
              <small>
                <bdi dir="ltr">
                  {e.version} · {e.screen} · {e.file}:{e.at}
                </bdi>
              </small>
              <time dateTime={new Date(e.lastAt).toISOString()}>
                {momentOf(language, e.lastAt)}
              </time>
            </span>
            <Button
              disabled={busy}
              onClick={() => void run(settleError(token, e.id)).then(setProblem)}
            >
              {t.admin.settled}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
