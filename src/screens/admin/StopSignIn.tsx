import { useState } from 'react';
import { pauseSignIn } from '../../admin/api';
import { useSending } from '../../hooks/useSending';
import type { Run } from '../../hooks/useSite';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Ask } from './Ask';
import { Problem } from './Problem';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  paused: boolean;
  run: Run;
}

/** For when something goes wrong: nobody signs in but an admin. Folded away, unless it is on. */
export function StopSignIn({ token, paused, run }: Props) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  const { busy, error, send } = useSending();
  const close = () => setAsking(false);
  const set = (stop: boolean) => void send(() => run(pauseSignIn(token, stop))).then(close);
  return (
    <details className={`${styles.block} ${styles.danger}`} open={paused || undefined}>
      <summary>{t.admin.danger}</summary>
      {paused ? (
        <>
          <p>{t.admin.stopped}</p>
          <Button disabled={busy} onClick={() => set(false)}>
            {t.admin.resume}
          </Button>
        </>
      ) : (
        <>
          <p>{t.admin.stopText}</p>
          <Button variant="danger" disabled={busy} onClick={() => setAsking(true)}>
            {t.admin.stop}
          </Button>
        </>
      )}
      <Problem error={error} />
      {asking && (
        <Ask
          danger
          title={t.admin.stop}
          yes={t.admin.stop}
          disabled={busy}
          onYes={() => set(true)}
          onClose={close}
        >
          <p>{t.admin.stopText}</p>
        </Ask>
      )}
    </details>
  );
}
