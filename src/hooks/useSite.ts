import { useCallback, useEffect, useState } from 'react';
import type { SiteOverview } from '../../shared/site';
import { askSite } from '../admin/api';
import { siteNews } from '../news';

/** Makes a change to the site. Resolves to what went wrong, or to null when it was made. */
export type Run = (call: Promise<SiteOverview>) => Promise<unknown>;

/** The site as a whole, for its admin, and what every change to it answered. */
export function useSite(token: string) {
  const [overview, setOverview] = useState<SiteOverview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const take = useCallback(
    (call: Promise<SiteOverview>) =>
      call.then(
        (next) => {
          setOverview(next);
          // The admin's own page shows the message at once too.
          siteNews.show(next.message && { he: next.message.he, en: next.message.en });
          return null;
        },
        (reason: unknown) => reason,
      ),
    [],
  );
  useEffect(() => void take(askSite(token)).then(setError), [take, token]);
  const run: Run = async (call) => {
    setBusy(true);
    const problem = await take(call);
    setBusy(false);
    return problem;
  };
  return { overview, /** Why there is no overview. */ error, busy, run };
}
