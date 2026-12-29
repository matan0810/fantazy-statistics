import type { ReactNode } from 'react';
import { useModal } from '../hooks/useModal';
import { useI18n } from '../i18n/context';
import { Button } from './Button';
import styles from './Dialog.module.css';
import { CloseIcon } from './icons';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Small, with no title row: what is inside says its own name. */
  card?: boolean;
  /** Extra controls in the title row, before the close button. */
  actions?: ReactNode;
  children: ReactNode;
}

/** A window over the page, with its title and a way to close it. */
export function Dialog({ open, title, onClose, card = false, actions, children }: Props) {
  const { t } = useI18n();
  const modal = useModal(open, onClose);
  return (
    <dialog
      {...modal}
      className={card ? `${styles.dialog} ${styles.card}` : styles.dialog}
      aria-label={title}
    >
      {open && (
        <>
          <div className={styles.head}>
            {!card && <h2>{title}</h2>}
            {actions}
            <Button icon variant="quiet" aria-label={t.close} onClick={onClose}>
              <CloseIcon />
            </Button>
          </div>
          <div className={styles.body}>{children}</div>
        </>
      )}
    </dialog>
  );
}
