import type { League, Player } from '../../shared/types';
import { seasonLabel } from '../domain/competitions';
import type { Route } from '../domain/routes';
import { playerById, seasonById } from '../domain/stats';
import type { Strings } from './strings';

/** What a screen is called: in the browser's tab, and in the way back to it. */
export function pageName(
  route: Route,
  league: League,
  t: Strings,
  name: (player: Player) => string,
): string {
  switch (route.name) {
    case 'home':
    case 'seasons':
    case 'players':
    case 'records':
      return t.nav[route.name];
    case 'season': {
      const s = seasonById(league, route.id);
      return s ? `${t.competition[s.competition]} ${seasonLabel(s.year, s.competition)}` : '';
    }
    case 'player': {
      const p = playerById(league, route.id);
      return p ? name(p) : '';
    }
    case 'duel': {
      const [a, b] = route.ids.map((id) => playerById(league, id));
      return a && b ? t.duelOpen(name(a), name(b)) : '';
    }
    case 'lines':
      return t.linesTitle;
    case 'quiz':
      return t.quizTitle;
    case 'about':
      return t.about;
    case 'how-to-use':
      return t.guide.title;
    case 'settings':
      return t.settings.title;
    case 'my-medal':
    case 'join':
      return t.mine.title;
    case 'join-group':
      return t.mine.groupTitle;
    case 'admin':
    case 'signed-in':
      return t.admin.title;
  }
}
