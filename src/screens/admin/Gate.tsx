import { routeHash, type Route } from '../../domain/routes';
import { useAccount } from '../../hooks/useAccount';
import { playerById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { AdminHome } from './AdminHome';
import { NotAdmin } from './NotAdmin';
import { Correction } from './Correction';
import { Players } from './Players';
import { SeasonEditor } from './SeasonEditor';
import { SignIn } from './SignIn';
import { Join } from '../mine/Join';
import { JoinGroup } from '../mine/JoinGroup';
import { MyMedal } from '../mine/MyMedal';

interface Props {
  route: Extract<Route, { name: 'admin' | 'join' | 'join-group' | 'my-medal' }>;
}

/** Asks who is signed in, and shows of what the address names what they may open. */
export function Gate({ route }: Props) {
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
