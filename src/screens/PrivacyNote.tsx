import { useState } from 'react';
import { useI18n } from '../i18n/context';
import { Dialog } from '../ui/Dialog';
import { LockIcon } from '../ui/icons';
import styles from './Admin.module.css';

interface Props {
  /** The words of the link that opens it. */
  label: string;
  /** Under a button: small, with a lock and no underline. */
  quiet?: boolean;
  /** Open from the start: its own address leads to it. */
  open?: boolean;
  onClose?: () => void;
}

/** What the site keeps about anyone, for how long, and how it is deleted: over the page. */
export function PrivacyNote({ label, quiet = false, open: atFirst = false, onClose }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(atFirst);
  return (
    <>
      <button
        type="button"
        className={quiet ? styles.lock : styles.link}
        onClick={() => setOpen(true)}
      >
        {quiet && <LockIcon />}
        {label}
      </button>
      <Dialog
        open={open}
        title={t.privacy.title}
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
      >
        <div className={styles.note}>
          {t.privacy.parts.map(({ title, text }) => (
            <section key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </section>
          ))}
        </div>
      </Dialog>
    </>
  );
}
