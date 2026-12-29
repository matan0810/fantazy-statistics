const ANSWER_MS = 8000;

/** What the server tells everyone, signed in or not. The browser may only keep it to compare. */
export async function askOpen(path: '/league' | '/site'): Promise<unknown> {
  const response = await fetch(`${__API_ORIGIN__}${path}`, {
    cache: 'no-cache',
    credentials: 'omit',
    signal: AbortSignal.timeout(ANSWER_MS),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json();
}
