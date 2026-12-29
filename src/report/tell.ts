/** Tells the server, with no session and nothing of who asks. Quiet however it goes. */
export async function tell(path: '/errors' | '/uses', body: object): Promise<void> {
  try {
    await fetch(`${__API_ORIGIN__}${path}`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      // The visitor may leave at once: the call outlives the page.
      keepalive: true,
    });
  } catch {
    // Not worth a word to the visitor.
  }
}
