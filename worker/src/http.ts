import { isObject } from '../../shared/parse';
import type { Env } from './env';
import { kindOf } from './errors';

/** An error that is the caller's to see: its status and its (safe) message. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Sent with every answer: no sniffing, no caching unless a handler says so, no referrer. */
const BASE_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
};

/** CORS headers for an allowed origin (the site's own); none at all for any other. */
export function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = env.ALLOWED_ORIGINS.split(',').map((entry) => entry.trim());
  if (!origin || !allowed.includes(origin)) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    // Without this the browser hides from the site how long a refusal lasts.
    'Access-Control-Expose-Headers': 'Retry-After',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

/** Done, with nothing to say. */
export const noContent = (): Response => new Response(null, { status: 204, headers: BASE_HEADERS });

/** Reads a JSON body, refusing any other type, and anything larger than `maxBytes`. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  if (!/^application\/json\b/.test(request.headers.get('Content-Type') ?? ''))
    throw new HttpError(415, 'The body must be JSON');
  const tooLarge = () => new HttpError(413, 'The body is too large');
  if (Number(request.headers.get('Content-Length') ?? 0) > maxBytes) throw tooLarge();
  const body = await request.arrayBuffer();
  if (body.byteLength > maxBytes) throw tooLarge();
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new HttpError(400, 'The body is not valid JSON');
  }
}

const BODY_BYTES = 32_000;

/** The body, holding these fields and no other: an unknown one is refused, not ignored. */
export async function fieldsOf(request: Request, names: string[], optional: string[] = []) {
  const body = await readJson(request, BODY_BYTES);
  if (
    !isObject(body) ||
    names.some((name) => !(name in body)) ||
    Object.keys(body).some((name) => !names.includes(name) && !optional.includes(name))
  )
    throw new HttpError(400, 'Invalid request');
  return body;
}

/** The caller's copy, named by its ETag, is still the latest: no body. */
export function notModified(headers: Record<string, string>): Response {
  return new Response(null, { status: 304, headers: { ...BASE_HEADERS, ...headers } });
}

/**
 * Runs a handler and turns what it throws into an answer. An `HttpError` says what it chose
 * to say; anything else is a plain 500 that names nothing: no message, no stack, no data.
 */
export async function guard(
  run: () => Promise<Response>,
  /** Told the kind of a failure that is the server's own. */
  failed: (kind: string) => Promise<void>,
): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof HttpError) {
      if (error.status >= 500) await failed(`HTTP ${error.status}`);
      return json({ error: error.message }, error.status, error.headers);
    }
    // Only the kind of error is logged, never its message, which may hold data.
    console.error('unhandled', kindOf(error));
    await failed(kindOf(error));
    return json({ error: 'Something went wrong' }, 500);
  }
}
