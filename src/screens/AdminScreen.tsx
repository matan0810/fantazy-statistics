import type { Route } from '../domain/routes';
import { useAccount } from '../hooks/useAccount';
import { useI18n } from '../i18n/context';
import { Button } from '../ui/Button';
import { AdminHome } from './admin/AdminHome';
import { NotAdmin } from './admin/NotAdmin';
import { Correction } from './admin/Correction';
import { SeasonEditor } from './admin/SeasonEditor';
import { SignedIn } from './admin/SignedIn';
import { SignIn } from './admin/SignIn';
import styles from './Admin.module.css';

type AdminRoute = Extract<Route, { name: 'admin' | 'signed-in' }>;

/** The owner's area, loaded only when it is opened: visitors never need its code. */
export default function AdminScreen({ route }: { route: AdminRoute }) {
  // Inside another page's frame a click could be stolen, and this is the one area where it matters.
  if (window.self !== window.top) return null;
  return (
    <main className={styles.page}>
      {route.name === 'signed-in' ? <SignedIn end={route.end} /> : <Admin edit={route.edit} />}
    </main>
  );
}

function Admin({ edit }: { edit?: number | 'new' }) {
  const { t } = useI18n();
  const { state, retry, leave } = useAccount();
  if (state.is === 'out') return <SignIn />;
  if (state.is === 'asking') return <p role="status">{t.loading}</p>;
  if (state.is === 'unreachable')
    return (
      <>
        <p role="alert">{t.admin.errors.offline}</p>
        <Button onClick={retry}>{t.admin.retry}</Button>
      </>
    );
  const { token, me } = state;
  if (!me.admin) return <NotAdmin token={token} code={me.code} onLeave={leave} />;
  if (edit === undefined) return <AdminHome token={token} code={me.code} onLeave={leave} />;
  if (edit === 'new') return <SeasonEditor key={edit} token={token} id={null} />;
  return <Correction key={edit} token={token} id={edit} />;
}
