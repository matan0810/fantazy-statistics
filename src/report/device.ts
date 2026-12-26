import { readStored } from '../hooks/storage';

/** Reads what this device saved, checked. */
export function saved<T>(key: string, fallback: T, parse: (value: unknown) => T | undefined): T {
  try {
    return readStored(localStorage.getItem(key), fallback, parse);
  } catch {
    return fallback;
  }
}

/** Saves, and says whether it was: a device that cannot would tell the same thing every visit. */
export function save(key: string, value: object): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Tells the server, with no session and nothing of who asks. Quiet however it goes. */
export async function tell(path: '/errors' | '/uses', body: object): Promise<void> {
  try {
    await fetch(`${__API_ORIGIN__}${path}`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      // The visitor may leave at once: the call outlives the page.
      keepalive: true,
    });
  } catch {
    // Not worth a word to the visitor.
  }
}
