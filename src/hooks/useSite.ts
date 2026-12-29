import { useEffect } from 'react';
import type { SiteOverview } from '../../shared/site';
import { askSite } from '../admin/api';
import { siteNews } from '../news';
import { useAnswer } from './useAnswer';

/** Makes a change to the site, which is answered with how the site stands after it. */
export type Run = (call: Promise<SiteOverview>) => Promise<void>;

/** The site as a whole, for its admin, and what every change to it answered. */
export function useSite(token: string) {
  const { answer: overview, error, take } = useAnswer(askSite, token);
  // The admin's own page shows the message at once too.
  useEffect(() => {
    if (!overview) return;
    const { message } = overview;
    siteNews.show(message && { he: message.he, en: message.en });
  }, [overview]);
  const run: Run = async (call) => take(await call);
  return { overview, /** Why there is no overview. */ error, run };
}
