import { lazy, Suspense, useEffect } from 'react';
import { routeHash } from './domain/routes';
import { latestSeason, playerById, seasonById } from './domain/stats';
import { seasonLabel } from './domain/competitions';
import { useLocalStorage } from './hooks/useLocalStorage';
import { usePointerLight } from './hooks/usePointerLight';
import { useRoute } from './hooks/useRoute';
import { useLeague } from './league';
import { useI18n } from './i18n/context';
import { Footer } from './layout/Footer';
import { Header } from './layout/Header';
import { DuelScreen } from './screens/DuelScreen';
import { Home } from './screens/Home';
import { NoConnection } from './screens/NoConnection';
import { PlayerScreen } from './screens/PlayerScreen';
import { PrivacyScreen } from './screens/PrivacyScreen';
import { QuizScreen } from './screens/QuizScreen';
import { RecordsScreen } from './screens/RecordsScreen';
import { SeasonScreen } from './screens/SeasonScreen';

// A file of its own, so visitors do not load the screens of those who sign in. It is not kept offline, and a
// page left open over a release asks for one that is gone: both say so instead of breaking.
const AdminScreen = lazy(() =>
  import('./screens/AdminScreen').catch(() => ({ default: NoConnection })),
);

// Keys keep the site's first name, so visitors' saved choices survive the rename.
const LAST_SEASON_KEY = 'hall-of-fame:season';

export function App() {
  usePointerLight();
  const league = useLeague();
  const route = useRoute(league);
  const { t, name } = useI18n();
  const [lastSeason, setLastSeason] = useLocalStorage<number | null>(LAST_SEASON_KEY, null, (v) =>
    typeof v === 'number' && Number.isInteger(v) ? v : undefined,
  );
  const fallbackSeason = latestSeason(league, 'ucl')?.id ?? 1;
  const seasonsHref = routeHash({
    name: 'season',
    id: lastSeason !== null && seasonById(league, lastSeason) ? lastSeason : fallbackSeason,
  });

  useEffect(() => {
    if (route.name === 'season' && route.id !== lastSeason) setLastSeason(route.id);
  }, [route, lastSeason, setLastSeason]);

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
    } else if (route.name === 'records') page = t.recordsTitle;
    else if (route.name === 'quiz') page = t.quizTitle;
    else if (route.name === 'privacy') page = t.privacy.title;
    else if (route.name === 'my-medal' || route.name === 'join') page = t.mine.title;
    else if (route.name === 'admin' || route.name === 'signed-in') page = t.admin.title;
    document.title = page ? `${page} · ${t.brand}` : `${t.brand} · ${t.league}`;
  }, [league, route, t, name]);

  return (
    <>
      <Header route={route} seasonsHref={seasonsHref} />
      {route.name === 'home' && <Home />}
      {route.name === 'season' && <SeasonScreen id={route.id} />}
      {route.name === 'player' && (
        <PlayerScreen key={route.id} id={route.id} competition={route.competition} />
      )}
      {route.name === 'records' && <RecordsScreen />}
      {route.name === 'duel' && <DuelScreen key={route.ids.join()} ids={route.ids} />}
      {route.name === 'quiz' && <QuizScreen />}
      {route.name === 'privacy' && <PrivacyScreen />}
      {(route.name === 'admin' ||
        route.name === 'signed-in' ||
        route.name === 'join' ||
        route.name === 'my-medal') && (
        <Suspense fallback={null}>
          <AdminScreen route={route} />
        </Suspense>
      )}
      <Footer />
    </>
  );
}
