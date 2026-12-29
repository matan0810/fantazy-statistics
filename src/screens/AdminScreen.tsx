import type { Route } from '../domain/routes';
import { Gate } from './admin/Gate';
import { SignedIn } from './admin/SignedIn';
import styles from './Admin.module.css';

type AdminRoute = Extract<
  Route,
  { name: 'admin' | 'signed-in' | 'join' | 'join-group' | 'my-medal' }
>;

/** Everything behind a sign-in, loaded only when it is opened: visitors never need its code. */
export default function AdminScreen({ route }: { route: AdminRoute }) {
  // Inside another page's frame a click could be stolen, and this is the one place where it matters.
  if (window.self !== window.top) return null;
  return (
    <main className={styles.page}>
      {route.name === 'signed-in' ? <SignedIn end={route.end} /> : <Gate route={route} />}
    </main>
  );
}
