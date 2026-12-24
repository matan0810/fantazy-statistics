import { useCallback, useEffect, useState } from 'react';
import { askPeople, type People } from '../admin/api';

/** Who is connected and which links are out, from the server, on opening and on `load`. */
export function usePeople(token: string) {
  const [people, setPeople] = useState<People | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = useCallback(
    () =>
      askPeople(token).then((next) => {
        setPeople(next);
        setError(null);
      }, setError),
    [token],
  );
  useEffect(() => void load(), [load]);
  return { people, error, load };
}
