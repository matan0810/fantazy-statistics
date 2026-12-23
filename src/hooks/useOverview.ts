import { useCallback, useEffect, useState } from 'react';
import { askOverview, type Overview } from '../admin/api';

/** Which seasons are open and what was changed, from the server, on opening and on `load`. */
export function useOverview(token: string) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(
    () =>
      askOverview(token).then((next) => {
        setOverview(next);
        setError(null);
      }, setError),
    [token],
  );
  useEffect(() => void load(), [load]);
  return { overview, error, load };
}
