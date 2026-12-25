import type { ReactNode } from 'react';
import { peekAt } from '../hooks/usePeek';
import { Go } from './Go';
import styles from './Row.module.css';

/** The site's one kind of list: lines between hairlines, each opening a page. */
export function Rows({ children }: { children: ReactNode }) {
  return <ul className={styles.rows}>{children}</ul>;
}

interface Props {
  href: string;
  /** Shown in a window over the page first, instead of leaving it. */
  peek?: boolean;
  /** Before the words: a medal, a place, a season. */
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** The figure the line is about, in gold at its far end. */
  value?: ReactNode;
}

/** A line of the list. */
export function Row({ href, peek = false, lead, title, sub, value }: Props) {
  return (
    <li>
      <a className={`${styles.row} lit`} href={href} onClick={peek ? peekAt : undefined}>
        {lead && <span className={styles.lead}>{lead}</span>}
        <span className={styles.text}>
          <span className={styles.title}>{title}</span>
          {sub && <span className={styles.sub}>{sub}</span>}
        </span>
        {value != null && <span className={`${styles.value} num`}>{value}</span>}
        <Go />
      </a>
    </li>
  );
}
