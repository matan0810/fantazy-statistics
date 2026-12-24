// Takes the place of the site's service worker at its first address, which would go on showing
// its saved copy for ever: removes that copy and itself, and opens the page again, which now
// sends to the new address.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  const leave = async () => {
    const names = await caches.keys();
    // Only this site's copies: the account's other sites share the origin.
    await Promise.all(
      names.filter((n) => n.startsWith('hall-of-fame-')).map((n) => caches.delete(n)),
    );
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) {
      const url = new URL(client.url);
      // Without a change before the #, the browser would only move within the old page.
      url.search = '?moved';
      await client.navigate(url.href).catch(() => undefined);
    }
  };
  event.waitUntil(leave());
});
