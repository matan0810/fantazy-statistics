import { useState } from 'react';

/** Something being sent to the server: whether it is on its way, and what went wrong with it. */
export function useSending() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const clear = () => setError(null);
  /** Resolves to whether it went well. What is to be done when it did is part of the work. */
  const send = async (work: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    clear();
    try {
      await work();
      return true;
    } catch (reason) {
      setError(reason);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, clear, send };
}
