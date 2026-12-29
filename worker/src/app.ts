import type { Env } from './env';
import { corsHeaders, guard, HttpError, json } from './http';
import { recordError } from './errors';
import { addDeviceError, countUses } from './devices';
import { finishSignIn, startSignIn, toSite } from './auth';
import { correct, overview, saveSeason, undo } from './changes';
import { getLeague } from './league';
import { addPicture, getPicture } from './pictures';
import {
  closeGroup,
  disconnect,
  invite,
  inviteGroup,
  join,
  nameManager,
  openGroup,
  people,
} from './people';
import { addPlayer, chooseLook, giveMedal, removePlayer } from './players';
import { clearMessage, getSite, readSite, setMessage, setPause, settleError } from './site';
import { deleteMe, me, signOut, startSession } from './session';

/** The service's name, as the health address reports it. */
export const SERVICE = 'pantheon-api';

type Handler = (request: Request, env: Env) => Promise<Response>;
type Route = [method: string, path: string, run: Handler];

/** Every address the API answers, by method and path (`*` ends an open one). Anything else is refused. */
const ROUTES: Route[] = [
  ['GET', '/health', async () => json({ ok: true, service: SERVICE })],
  ['GET', '/league', getLeague],
  ['GET', '/site', getSite],
  ['GET', '/proof/*', getPicture],
  // from visitors' devices, with nothing of who
  ['POST', '/errors', addDeviceError],
  ['POST', '/uses', countUses],
  // signing in
  ['GET', '/auth/google', startSignIn],
  ['GET', '/auth/google/callback', finishSignIn],
  ['POST', '/auth/session', startSession],
  ['DELETE', '/auth/session', signOut],
  ['GET', '/me', me],
  ['DELETE', '/me', deleteMe],
  // for the player an account is connected to
  ['POST', '/me/player', join],
  ['POST', '/me/group', openGroup],
  ['POST', '/me/medal', chooseLook],
  // for admins alone: each asks `adminOf` first
  ['POST', '/admin/season', saveSeason],
  ['POST', '/admin/undo', undo],
  ['POST', '/admin/correct', correct],
  ['GET', '/admin/overview', overview],
  ['GET', '/admin/site', readSite],
  ['POST', '/admin/message', setMessage],
  ['DELETE', '/admin/message', clearMessage],
  ['POST', '/admin/pause', setPause],
  ['DELETE', '/admin/errors/*', settleError],
  ['POST', '/admin/pictures', addPicture],
  ['POST', '/admin/manager', nameManager],
  ['POST', '/admin/player/remove', removePlayer],
  // for admins and the managers they named: each asks `managerOf` first
  ['GET', '/admin/people', people],
  ['POST', '/admin/player', addPlayer],
  ['POST', '/admin/medal', giveMedal],
  ['POST', '/admin/invite', invite],
  ['POST', '/admin/group', inviteGroup],
  ['DELETE', '/admin/group', closeGroup],
  ['POST', '/admin/disconnect', disconnect],
];

/** Where a person's own tab goes, and not the site's code: a failure there leads back to the site. */
const VISITED = ['/auth/google', '/auth/google/callback'];

const matches = (path: string, pathname: string) =>
  path.endsWith('*') ? pathname.startsWith(path.slice(0, -1)) : path === pathname;

/** Runs the one of an address's handlers that is for the request's method. */
async function run(here: Route[], request: Request, env: Env): Promise<Response> {
  const found = here.find(([method]) => method === request.method);
  if (found) return found[2](request, env);
  if (here.length) throw new HttpError(405, 'Method not allowed');
  throw new HttpError(404, 'Not found');
}

/**
 * Every request: preflight, the router inside `guard`, CORS for the site's own origin, and
 * one log line. An unknown path is not logged as sent, since it could hold anything.
 */
export async function handle(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const here = ROUTES.filter(([, path]) => matches(path, pathname));
  const known = here[0]?.[1] ?? '(unknown)';
  const found =
    request.method === 'OPTIONS'
      ? new Response(null, { status: 204 })
      : await guard(
          () => run(here, request, env),
          (kind) => recordError(env.DB, `${request.method} ${known}`, kind),
        );
  const lost = request.method === 'GET' && VISITED.includes(known) && found.status >= 400;
  const answer = lost ? toSite(env, { error: 'failed' }) : found;
  for (const [name, value] of Object.entries(corsHeaders(request, env)))
    answer.headers.set(name, value);
  console.log(request.method, known, found.status);
  return answer;
}
