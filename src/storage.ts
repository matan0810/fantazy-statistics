/**
 * What the site keeps on the device (`saved.ts` has the names). Anything stored there may have been
 * written by an older release or edited by hand, so it is parsed and checked, never cast. Storage may
 * also be closed (private mode) or full: the site then works on what it has in memory.
 */
export function readStored<T>(
  raw: string | null,
  fallback: T,
  parse: (value: unknown) => T | undefined,
): T {
  if (raw === null) return fallback;
  try {
    return parse(JSON.parse(raw)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function load<T>(key: string, fallback: T, parse: (value: unknown) => T | undefined): T {
  try {
    return readStored(localStorage.getItem(key), fallback, parse);
  } catch {
    return fallback;
  }
}

/** Keeps a value, and says whether it could. */
export function keep(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function drop(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing could be kept, so there is nothing to drop.
  }
}
