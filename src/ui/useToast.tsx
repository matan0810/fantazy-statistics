import { useEffect, useState } from 'react';
import styles from './Toast.module.css';

const SHOWN_MS = 2400;

/** A short confirmation at the bottom of the screen that clears itself: it, and what says it. */
export function useToast() {
  const [message, say] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => say(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [message]);
  const toast = message && (
    <div className={styles.toast} role="status">
      {message}
    </div>
  );
  return { toast, say };
}
