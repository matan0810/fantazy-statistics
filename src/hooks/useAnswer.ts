import { useCallback, useEffect, useState } from 'react';

/**
 * What the server answers whoever is signed in, asked on opening and again on `load`; `take` puts a
 * newer answer in its place.
 */
export function useAnswer<T>(ask: (token: string) => Promise<T>, token: string) {
  const [answer, setAnswer] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(
    () =>
      ask(token).then((next) => {
        setAnswer(next);
        setError(null);
      }, setError),
    [ask, token],
  );
  useEffect(() => void load(), [load]);
  return { answer, error, load, take: setAnswer };
}
