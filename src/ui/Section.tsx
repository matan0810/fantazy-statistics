import type { ReactNode } from 'react';
import { useReveal } from '../hooks/useReveal';
import styles from './Section.module.css';

interface Props {
  title: string;
  hint?: string;
  /** A link or control at the far end of the heading. */
  action?: ReactNode;
  id: string;
  children: ReactNode;
}

/** A titled part of a page: the title at the start, a line about it at the far end. */
export function Section({ title, hint, action, id, children }: Props) {
  const headingId = `${id}-title`;
  const [ref, shown] = useReveal<HTMLElement>();
  return (
    <section
      ref={ref}
      className={styles.section}
      aria-labelledby={headingId}
      data-revealed={shown ? '' : undefined}
    >
      <div className={styles.head}>
        <h2 className={styles.title} id={headingId}>
          {title}
        </h2>
        {(hint || action) && (
          <div className={styles.side}>
            {hint && <p>{hint}</p>}
            {action}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}
