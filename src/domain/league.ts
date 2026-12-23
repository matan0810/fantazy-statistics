import { parseLeagueDoc } from '../../shared/leagueDoc';
import players from '../data/players.json';
import proofs from '../data/proofs.json';
import results from '../data/results.json';
import { revision } from '../data/revision.json';
import seasons from '../data/seasons.json';

/**
 * The league as built into the site, validated once at load: what a first visit shows until
 * the server answers. Screens read the latest with `useLeague` (src/league/), never this.
 */
export const builtIn = parseLeagueDoc({ revision, players, seasons, results, proofs });
export const { league } = builtIn;
