import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import styles from '../Admin.module.css';

interface Props {
  title: string;
  /** What the button does, in words. */
  yes: string;
  /** It cannot be undone, or others feel it. */
  danger?: boolean;
  disabled?: boolean;
  onYes: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** A question before something is done. Shown while it is asked, with Cancel in focus. */
export function Ask({ title, yes, danger, disabled, onYes, onClose, children }: Props) {
  const { t } = useI18n();
  const cancel = useRef<HTMLButtonElement>(null);
  // After the dialog's own effect, which opens it with the focus on its first button.
  useEffect(() => cancel.current?.focus(), []);
  return (
    <Dialog open title={title} onClose={onClose}>
      <div className={styles.ask}>
        {children}
        <div className={styles.actions}>
          <Button ref={cancel} onClick={onClose}>
            {t.cancel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} disabled={disabled} onClick={onYes}>
            {yes}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
