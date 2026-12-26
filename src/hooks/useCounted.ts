import { useEffect } from 'react';
import { useWho } from '../admin/role';

/**
 * Counts the visit, and that it was signed in, once a day for this device; never an admin's. The
 * code that counts comes after the screen, so it never slows it. Only the built site: work on it is
 * not use.
 */
export function useCounted(): void {
  const { signedIn, role } = useWho();
  const admin = role === 'admin';
  useEffect(() => {
    if (admin || !import.meta.env.PROD) return;
    import('../report/reportUses')
      .then((m) => m.reportUses(signedIn ? ['visit', 'account'] : ['visit']))
      .catch(() => undefined);
  }, [signedIn, admin]);
}
