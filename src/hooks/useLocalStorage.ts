import { useCallback, useState } from 'react';
import { keep, load } from '../storage';

/**
 * `useState` that survives reloads. What was saved is checked by `parse` (undefined means
 * "not valid": the fallback is used); where nothing can be kept, it lasts as long as the page.
 */
export function useLocalStorage<T>(
  key: string,
  fallback: T,
  parse: (value: unknown) => T | undefined,
) {
  const [value, setValue] = useState<T>(() => load(key, fallback, parse));

  const update = useCallback(
    (next: T) => {
      setValue(next);
      keep(key, next);
    },
    [key],
  );

  return [value, update] as const;
}
