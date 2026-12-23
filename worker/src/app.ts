import type { Env } from './env';
import { corsHeaders, guard, HttpError, json } from './http';
import { getLeague } from './league';

/** The service's name, as the health address reports it. */
export const SERVICE = 'pantheon-api';

type Handler = (request: Request, env: Env) => Promise<Response>;

/** Every address the API answers, by method and path. Anything else is refused. */
const ROUTES: [method: string, path: string, run: Handler][] = [
  ['GET', '/health', async () => json({ ok: true, service: SERVICE })],
  ['GET', '/league', getLeague],
];

async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const here = ROUTES.filter(([, path]) => path === pathname);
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
  const answer =
    request.method === 'OPTIONS'
      ? new Response(null, { status: 204 })
      : await guard(() => route(request, env));
  for (const [name, value] of Object.entries(corsHeaders(request, env)))
    answer.headers.set(name, value);
  const { pathname } = new URL(request.url);
  const known = ROUTES.some(([, path]) => path === pathname);
  console.log(request.method, known ? pathname : '(unknown)', answer.status);
  return answer;
}
