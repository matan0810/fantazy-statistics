/**
 * What the site keeps in a history entry's state, without disturbing anything else there: the
 * entry's id, the page it was reached from, and what is peeked at over it.
 */
function field(state: unknown, name: string): unknown {
  return typeof state === 'object' && state !== null
    ? Object.entries(state).find(([key]) => key === name)?.[1]
    : undefined;
}

function withField(state: unknown, name: string, value: unknown): Record<string, unknown> {
  return typeof state === 'object' && state !== null
    ? { ...state, [name]: value }
    : { [name]: value };
}

const text = (value: unknown) => (typeof value === 'string' ? value : null);

export const entryOf = (state: unknown): string | null => text(field(state, 'entry'));
export const withEntry = (state: unknown, entry: string) => withField(state, 'entry', entry);

/** The address peeked at in a window over the page, if one is open. */
export const peekOf = (state: unknown): string | null => text(field(state, 'peek'));
export const withPeek = (state: unknown, hash: string) => withField(state, 'peek', hash);

/** The page a reader came from, and how many steps back it is. None for a first page: 0 steps. */
export interface Origin {
  hash: string;
  steps: number;
}

export const NO_ORIGIN: Origin = { hash: '', steps: 0 };

/** Null for an entry the site has not seen yet. */
export function originOf(state: unknown): Origin | null {
  const origin = field(state, 'origin');
  const hash = field(origin, 'hash');
  const steps = field(origin, 'steps');
  return typeof hash === 'string' && typeof steps === 'number' && Number.isInteger(steps)
    ? { hash, steps: Math.max(0, steps) }
    : null;
}

export const withOrigin = (state: unknown, origin: Origin) => withField(state, 'origin', origin);

/**
 * Where a page just opened was reached from: the page before it. A step from season to season
 * is a walk along one page, so it keeps where the walk began.
 */
export function nextOrigin(before: { hash: string; origin: Origin }, walk: boolean): Origin {
  if (!walk) return { hash: before.hash, steps: 1 };
  const { hash, steps } = before.origin;
  return steps ? { hash, steps: steps + 1 } : NO_ORIGIN;
}
