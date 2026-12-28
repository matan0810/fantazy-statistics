import { lazy, Suspense, useEffect } from 'react';
import { useCounted } from './hooks/useCounted';
import { useLongPress } from './hooks/useLongPress';
import { usePointerLight } from './hooks/usePointerLight';
import { useRoute } from './hooks/useRoute';
import { useLeague } from './league';
import { useI18n } from './i18n/context';
import { pageName } from './i18n/pageName';
import { BackLink } from './layout/BackLink';
import { Footer } from './layout/Footer';
import { Header } from './layout/Header';
import { SiteMessage } from './layout/SiteMessage';
import { Peek } from './peek/Peek';
import { AboutScreen } from './screens/AboutScreen';
import { DuelScreen } from './screens/DuelScreen';
import { GuideScreen } from './screens/GuideScreen';
import { Home } from './screens/Home';
import { LinesScreen } from './screens/LinesScreen';
import { NoConnection } from './screens/NoConnection';
import { PlayerScreen } from './screens/PlayerScreen';
import { PlayersScreen } from './screens/PlayersScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { QuizScreen } from './screens/QuizScreen';
import { RecordsScreen } from './screens/RecordsScreen';
import { SeasonScreen } from './screens/SeasonScreen';
import { SeasonsScreen } from './screens/SeasonsScreen';

// A file of its own, so visitors do not load the screens of those who sign in. It is not kept offline, and a
// page left open over a release asks for one that is gone: both say so instead of breaking.
const AdminScreen = lazy(() =>
  import('./screens/AdminScreen').catch(() => ({ default: NoConnection })),
);

export function App() {
  usePointerLight();
  useLongPress();
  useCounted();
  const league = useLeague();
  const { route, origin } = useRoute(league);
  const { t, name } = useI18n();

  // The tab title names the screen.
  useEffect(() => {
    const page = route.name === 'home' ? '' : pageName(route, league, t, name);
    document.title = page ? `${page} · ${t.brand}` : t.brand;
  }, [league, route, t, name]);

  return (
    <>
      <Header route={route} />
      <SiteMessage />
      <BackLink route={route} origin={origin} />
      {route.name === 'home' && <Home />}
      {route.name === 'seasons' && <SeasonsScreen {...route} />}
      {route.name === 'season' && <SeasonScreen id={route.id} />}
      {route.name === 'players' && <PlayersScreen />}
      {route.name === 'player' && <PlayerScreen key={route.id} {...route} />}
      {route.name === 'lines' && <LinesScreen {...route} />}
      {route.name === 'records' && <RecordsScreen {...route} />}
      {route.name === 'duel' && <DuelScreen key={route.ids.join()} ids={route.ids} />}
      {route.name === 'quiz' && <QuizScreen />}
      {route.name === 'settings' && <SettingsScreen />}
      {route.name === 'how-to-use' && <GuideScreen />}
      {route.name === 'about' && <AboutScreen />}
      {(route.name === 'admin' ||
        route.name === 'signed-in' ||
        route.name === 'join' ||
        route.name === 'join-group' ||
        route.name === 'my-medal') && (
        <Suspense fallback={null}>
          <AdminScreen route={route} />
        </Suspense>
      )}
      <Footer />
      <Peek under={route} />
    </>
  );
}
