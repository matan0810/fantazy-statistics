import { routeHash, type Route } from '../domain/routes';
import { useAccount } from '../hooks/useAccount';
import { playerById } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Button } from '../ui/Button';
import { Account } from './admin/Account';
import { AdminHome } from './admin/AdminHome';
import { NotAdmin } from './admin/NotAdmin';
import { Correction } from './admin/Correction';
import { Players } from './admin/Players';
import { SeasonEditor } from './admin/SeasonEditor';
import { SignedIn } from './admin/SignedIn';
import { SignIn } from './admin/SignIn';
import { Join } from './mine/Join';
import { JoinGroup } from './mine/JoinGroup';
import { MyMedal } from './mine/MyMedal';
import styles from './Admin.module.css';

type AdminRoute = Extract<
  Route,
  { name: 'admin' | 'signed-in' | 'join' | 'join-group' | 'my-medal' | 'account' }
>;

/** Everything behind a sign-in, loaded only when it is opened: visitors never need its code. */
export default function AdminScreen({ route }: { route: AdminRoute }) {
  // Inside another page's frame a click could be stolen, and this is the one place where it matters.
  if (window.self !== window.top) return null;
  return (
    <main className={styles.page}>
      {route.name === 'signed-in' ? <SignedIn end={route.end} /> : <Inside route={route} />}
    </main>
  );
}

function Inside({ route }: { route: Exclude<AdminRoute, { name: 'signed-in' }> }) {
  const { t } = useI18n();
  const league = useLeague();
  const { state, retry, leave } = useAccount();
  if (state.is === 'out') {
    const player = route.name === 'join' ? playerById(league, route.id) : undefined;
    return <SignIn back={routeHash(route)} player={player} group={route.name === 'join-group'} />;
  }
  if (state.is === 'asking') return <p role="status">{t.loading}</p>;
  if (state.is === 'unreachable')
    return (
      <>
        <p role="alert">{t.admin.errors.offline}</p>
        <Button onClick={retry}>{t.admin.retry}</Button>
      </>
    );
  const { token, me } = state;
  if (route.name === 'account') return <Account token={token} me={me} onLeave={leave} />;
  if (route.name === 'my-medal')
    return (
      <MyMedal token={token} player={me.player} admin={me.admin} onJoined={retry} onLeave={leave} />
    );
  if (route.name === 'join')
    return <Join id={route.id} code={route.code} token={token} me={me.player} onJoined={retry} />;
  if (route.name === 'join-group')
    return <JoinGroup code={route.code} token={token} me={me.player} onJoined={retry} />;
  const { edit } = route;
  if (!me.admin && me.manager) return <Players token={token} admin={false} />;
  if (!me.admin) return <NotAdmin token={token} code={me.code} onLeave={leave} />;
  if (edit === undefined) return <AdminHome token={token} />;
  if (edit === 'players') return <Players token={token} admin />;
  if (edit === 'new') return <SeasonEditor key={edit} token={token} id={null} />;
  return <Correction key={edit} token={token} id={edit} />;
}
