import { lazy, Suspense, useEffect } from 'react';
import { playerById, seasonById } from './domain/stats';
import { seasonLabel } from './domain/competitions';
import { useLongPress } from './hooks/useLongPress';
import { usePointerLight } from './hooks/usePointerLight';
import { useRoute } from './hooks/useRoute';
import { useLeague } from './league';
import { useI18n } from './i18n/context';
import { Footer } from './layout/Footer';
import { Header } from './layout/Header';
import { AboutScreen } from './screens/AboutScreen';
import { DuelScreen } from './screens/DuelScreen';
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
  const league = useLeague();
  const route = useRoute(league);
  const { t, name } = useI18n();

  // The tab title names the screen.
  useEffect(() => {
    let page = '';
    if (route.name === 'season') {
      const s = seasonById(league, route.id);
      if (s) page = `${t.competition[s.competition]} ${seasonLabel(s.year, s.competition)}`;
    } else if (route.name === 'player') {
      const p = playerById(league, route.id);
      if (p) page = name(p);
    } else if (route.name === 'duel') {
      const [a, b] = route.ids.map((id) => playerById(league, id));
      if (a && b) page = t.duelOpen(name(a), name(b));
    } else if (route.name === 'seasons' || route.name === 'players' || route.name === 'records')
      page = t.nav[route.name];
    else if (route.name === 'lines') page = t.linesTitle;
    else if (route.name === 'about') page = t.about;
    else if (route.name === 'quiz') page = t.quizTitle;
    else if (route.name === 'privacy') page = t.privacy.title;
    else if (route.name === 'settings') page = t.settings.title;
    else if (route.name === 'my-medal' || route.name === 'join') page = t.mine.title;
    else if (route.name === 'join-group') page = t.mine.groupTitle;
    else if (route.name === 'admin' || route.name === 'signed-in') page = t.admin.title;
    document.title = page ? `${page} · ${t.brand}` : `${t.brand} · ${t.league}`;
  }, [league, route, t, name]);

  return (
    <>
      <Header route={route} />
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
      {(route.name === 'about' || route.name === 'privacy') && (
        <AboutScreen key={route.name} privacy={route.name === 'privacy'} />
      )}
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
    </>
  );
}
