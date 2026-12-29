import { parseRoute, routeHash, type Route } from '../domain/routes';
import { playerById, seasonById } from '../domain/stats';
import { closePeek, followPeek, usePeek } from '../hooks/usePeek';
import { useI18n } from '../i18n/context';
import { pageName } from '../i18n/pageName';
import { useLeague } from '../league';
import { ButtonLink } from '../ui/ButtonLink';
import { Dialog } from '../ui/Dialog';
import styles from './Peek.module.css';
import { PlayerPeek } from './PlayerPeek';
import { SeasonPeek } from './SeasonPeek';

/**
 * Who a player is or how a season ended, in a window over the page the reader is on, with the
 * way to the full page. What it tells first is what the page under it is about.
 */
export function Peek({ under }: { under: Route }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const hash = usePeek();
  const route = hash === null ? null : parseRoute(hash, league);
  const player = route?.name === 'player' ? playerById(league, route.id) : undefined;
  const season = route?.name === 'season' ? seasonById(league, route.id) : undefined;
  const open = player !== undefined || season !== undefined;
  return (
    <Dialog
      open={open}
      title={route && open ? pageName(route, league, t, name) : ''}
      onClose={closePeek}
      card
    >
      {route && open && (
        <div className={styles.peek}>
          {player && (
            <PlayerPeek
              player={player}
              season={under.name === 'season' ? seasonById(league, under.id) : undefined}
            />
          )}
          {season && (
            <SeasonPeek season={season} players={under.name === 'player' ? [under.id] : []} />
          )}
          <ButtonLink variant="primary" href={routeHash(route)} onClick={followPeek}>
            {player ? t.toPlayer(name(player)) : t.toFullSeason}
          </ButtonLink>
        </div>
      )}
    </Dialog>
  );
}
