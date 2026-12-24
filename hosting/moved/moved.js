// Goes on to the same screen at the site's new address: what follows the # names it, and a
// personal link's code is there too, so it is never sent to a server.
const HOME = 'https://pantheon.mey-apps.workers.dev/';
// The account's other sites share this origin, so nothing of this one is left on it: above all,
// not a session.
try {
  for (const key of Object.keys(localStorage))
    if (key.startsWith('hall-of-fame:')) localStorage.removeItem(key);
} catch {
  // no storage: nothing to remove
}
location.replace(HOME + location.hash);
