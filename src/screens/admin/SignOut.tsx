import { endSession } from '../../admin/api';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';

/** Signing out of this device. */
export function SignOut({ token, onLeave }: { token: string; onLeave: () => void }) {
  const { t } = useI18n();
  // Signed out here even when the server cannot be told: its session is of no use without the token.
  const signOut = () =>
    void endSession(token)
      .catch(() => undefined)
      .then(onLeave);
  return <Button onClick={signOut}>{t.admin.signOut}</Button>;
}
