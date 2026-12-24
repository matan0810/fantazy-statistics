import { useEffect, useState } from 'react';
import { isSignInError } from '../../../shared/account';
import { finishSignIn } from '../../admin/account';
import { routeHash } from '../../domain/routes';
import { replaceAddress } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { errorText } from './errorText';
import { SignIn } from './SignIn';

/** A code works once: a second look at the same address must not spend it again. */
const trades = new Map<string, Promise<number | undefined>>();
const trade = (code: string) => {
  const begun = trades.get(code) ?? finishSignIn(code);
  trades.set(code, begun);
  return begun;
};

/** Where Google's sign-in comes back to: its code becomes a session, and leaves the address. */
export function SignedIn({ end }: { end: string }) {
  const { t } = useI18n();
  const [error, setError] = useState<unknown>(null);
  const reason = isSignInError(end) ? end : null;

  useEffect(() => {
    if (reason) return;
    trade(end).then((edit) => {
      replaceAddress(routeHash({ name: 'admin', edit }));
      window.location.reload();
    }, setError);
  }, [end, reason]);

  if (reason) return <SignIn problem={t.admin.signInErrors[reason]} />;
  if (error !== null)
    return <SignIn problem={`${t.admin.signInErrors.expired} ${errorText(t, error)}`} />;
  return <p role="status">{t.loading}</p>;
}
