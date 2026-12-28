import { isObject, PICTURE_PATH } from '../../shared/parse';
import type { Env } from './env';
import { HttpError, json, readJson } from './http';
import { address, limited } from './rate';
import { adminOf } from './session';
import { first, text } from './sql';

/** A screenshot, shrunk by the site before it is sent; base64 makes it a third longer. */
const MAX_BYTES = 500_000;

/** POST /admin/pictures {jpeg: base64}: keeps a screenshot, and says the path a season holds it by. */
export async function addPicture(request: Request, env: Env): Promise<Response> {
  await adminOf(request, env);
  const body = await readJson(request, (MAX_BYTES * 4) / 3 + 100);
  const data = isObject(body) ? body.jpeg : undefined;
  // `/9j/` is base64 for the three bytes every JPEG file starts with.
  if (typeof data !== 'string' || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4)
    throw new HttpError(400, 'Not a JPEG picture');
  const path = `/proof/${crypto.randomUUID().replaceAll('-', '')}.jpg`;
  await env.DB.prepare('INSERT INTO pictures (path, data, created_at) VALUES (?1, ?2, ?3)')
    .bind(path, data, Date.now())
    .run();
  return json({ path }, 201);
}

/**
 * GET /proof/<id>.jpg: open to all, like the site's own proofs. A picture never changes, so a
 * browser keeps it. It can only be shown inside a page or saved, never opened as a page.
 */
export async function getPicture(request: Request, env: Env): Promise<Response> {
  await limited(env, 'READ_LIMITER', address(request));
  const { pathname } = new URL(request.url);
  const row = PICTURE_PATH.test(pathname)
    ? await first(env.DB.prepare('SELECT data FROM pictures WHERE path = ?1').bind(pathname))
    : undefined;
  if (!row) throw new HttpError(404, 'Not found');
  const binary = atob(text(row, 'data'));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Disposition': 'attachment; filename="proof.jpg"',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  });
}
