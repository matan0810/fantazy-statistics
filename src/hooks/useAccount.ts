import { useCallback, useEffect, useState } from 'react';
import type { Me } from '../../shared/account';
import { forgetToken, readToken } from '../admin/token';
import { forgetRole, rememberRole, useWho } from '../admin/role';
import { ApiError, askMe } from '../admin/api';

type State =
  { is: 'out' } | { is: 'asking' } | { is: 'unreachable' } | { is: 'in'; token: string; me: Me };

const OUT: State = { is: 'out' };

/** Who is signed in on this device, as the server says. */
export function useAccount() {
  const [state, setState] = useState<State>(() => ({ is: readToken() ? 'asking' : 'out' }));
  const { signedIn } = useWho();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const token = readToken();
    if (!token) return;
    let gone = false;
    const show = (next: State) => gone || setState(next);
    askMe(token)
      .then((me) => {
        rememberRole(me);
        show({ is: 'in', token, me });
      })
      .catch((error: unknown) => {
        // The session ended: signing in again is all there is to do.
        const ended = error instanceof ApiError && error.status === 401;
        if (ended) {
          forgetToken();
          forgetRole();
        }
        show({ is: ended ? 'out' : 'unreachable' });
      });
    return () => {
      gone = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ is: 'asking' });
    setAttempt((n) => n + 1);
  }, []);
  const leave = useCallback(() => {
    forgetToken();
    forgetRole();
    setState({ is: 'out' });
  }, []);
  // Signing out is in the header's menu, over any screen.
  return { state: signedIn ? state : OUT, retry, leave };
}
