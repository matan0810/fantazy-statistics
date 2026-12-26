/**
 * Tells the server about an error, with nothing about the visitor. The code that does it is fetched
 * only then: a visit with no error downloads none of it. Only the built site: an error in
 * development is on the developer's screen.
 */
export function sendError(error: unknown, crash = false): void {
  if (!import.meta.env.PROD) return;
  import('./reportError').then((m) => m.reportError(error, crash)).catch(() => undefined);
}
