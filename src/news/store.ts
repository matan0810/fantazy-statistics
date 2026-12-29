import { isObject } from '../../shared/parse';
import { parseMessage, type SiteMessage } from '../../shared/site';
import { signal } from '../signal';

/** What an admin tells everyone, as the server last said. With no answer, what is known stays. */
export function createNews(load: () => Promise<unknown>) {
  let message: SiteMessage | null = null;
  const changed = signal();
  const show = (next: SiteMessage | null) => {
    if (JSON.stringify(next) === JSON.stringify(message)) return;
    message = next;
    changed.tell();
  };
  return {
    message: () => message,
    subscribe: changed.subscribe,
    /** For the admin who has just changed it. */
    show,
    refresh: async (): Promise<void> => {
      try {
        const raw = await load();
        const next = isObject(raw) ? parseMessage(raw.message) : undefined;
        if (next !== undefined) show(next);
      } catch {
        // The site works without it.
      }
    },
  };
}
