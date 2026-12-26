import { isObject } from '../../shared/parse';
import { parseMessage, type SiteMessage } from '../../shared/site';

/** What an admin tells everyone, as the server last said. With no answer, what is known stays. */
export function createNews(load: () => Promise<unknown>) {
  let message: SiteMessage | null = null;
  const listeners = new Set<() => void>();
  const show = (next: SiteMessage | null) => {
    if (JSON.stringify(next) === JSON.stringify(message)) return;
    message = next;
    listeners.forEach((tell) => tell());
  };
  return {
    message: () => message,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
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
