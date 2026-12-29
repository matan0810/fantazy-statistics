import type { ReactNode } from 'react';
import styles from './Row.module.css';

/** The site's one kind of list: lines between hairlines, each opening a page. */
export function Rows({ children }: { children: ReactNode }) {
  return <ul className={styles.rows}>{children}</ul>;
}
