import { useEffect, useRef, useState } from 'react';
import { pauseSignIn } from '../../admin/api';
import type { Run } from '../../hooks/useSite';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { errorText } from './errorText';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  paused: boolean;
  busy: boolean;
  run: Run;
}

/** For when something goes wrong: nobody signs in but an admin. Folded away, unless it is on. */
export function StopSignIn({ token, paused, busy, run }: Props) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  // After the dialog's own effect, which opens it with the focus on its first button.
  useEffect(() => {
    if (asking) cancel.current?.focus();
  }, [asking]);
  const [problem, setProblem] = useState<unknown>(null);
  const set = async (stop: boolean) => {
    setProblem(await run(pauseSignIn(token, stop)));
    setAsking(false);
  };
  const close = () => setAsking(false);
  return (
    <details className={`${styles.block} ${styles.danger}`} open={paused || undefined}>
      <summary>{t.admin.danger}</summary>
      {paused ? (
        <>
          <p>{t.admin.stopped}</p>
          <Button disabled={busy} onClick={() => void set(false)}>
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
      {problem !== null && <p role="alert">{errorText(t, problem)}</p>}
      <Dialog open={asking} title={t.admin.stop} onClose={close}>
        <div className={styles.ask}>
          <p>{t.admin.stopText}</p>
          <div className={styles.actions}>
            <Button ref={cancel} onClick={close}>
              {t.cancel}
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => void set(true)}>
              {t.admin.stop}
            </Button>
          </div>
        </div>
      </Dialog>
    </details>
  );
}
