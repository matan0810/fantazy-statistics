import { useEffect, useLayoutEffect, useMemo, useState, type MouseEvent } from 'react';
import type { League } from '../../shared/types';
import { parseRoute, routeHash, type Route } from '../domain/routes';
import { entryOf, withEntry } from './historyEntry';

/** Where the reader was on each page of this tab's history, by entry. */
const positions = new Map<string, number>();
let made = 0;

/** This history entry's id, given to it the first time it is seen. */
function currentEntry(): string {
  const known = entryOf(window.history.state);
  if (known) return known;
  const id = `${Date.now().toString(36)}.${made++}`;
  window.history.replaceState(withEntry(window.history.state, id), '');
  return id;
}

/** Changes the address in place, keeping the entry (and so its saved place). */
export function replaceAddress(hash: string) {
  window.history.replaceState(window.history.state, '', hash);
}

const REPLACED = 'pantheon:replaced';

/** Shows another tab of the same screen: its address takes this entry's, and the place is kept. */
export function replaceRoute(route: Route) {
  replaceAddress(routeHash(route));
  window.dispatchEvent(new Event(REPLACED));
}

/**
 * The current screen, from the address hash. Links are plain `<a href="#/...">`.
 *
 * Going back or forward returns to the place on the page where the reader left it; a new
 * page starts at the top, except a step from season to season, which keeps the place.
 */
export function useRoute(league: League): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  const route = useMemo(() => parseRoute(hash, league), [hash, league]);
  const [target, setTarget] = useState<{ top: number } | null>(null);

  // An unknown or old address is shown as its screen, and written back as such.
  useLayoutEffect(() => {
    const canonical = routeHash(parseRoute(window.location.hash, league));
    if (window.location.hash !== canonical) replaceAddress(canonical);
  }, [hash, league]);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    let entry = currentEntry();
    let shown = parseRoute(window.location.hash, league).name;
    // The entry is read at every scroll, not remembered: an entry can be added without a
    // hashchange (opening the address already shown), and its place belongs to it.
    const onScroll = () => positions.set(currentEntry(), window.scrollY);
    // Back and forward fire popstate, and hashchange too when the address changes; a
    // link fires hashchange alone. Each move is handled once.
    const onMove = () => {
      const next = currentEntry();
      if (next === entry) return;
      entry = next;
      const route = parseRoute(window.location.hash, league);
      const saved = positions.get(entry);
      const fromSeason = shown === 'season';
      shown = route.name;
      setHash(window.location.hash);
      if (saved !== undefined) setTarget({ top: saved });
      else if (!(fromSeason && route.name === 'season')) setTarget({ top: 0 });
    };
    const onReplace = () => setHash(window.location.hash);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener(REPLACED, onReplace);
    window.addEventListener('hashchange', onMove);
    window.addEventListener('popstate', onMove);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener(REPLACED, onReplace);
      window.removeEventListener('hashchange', onMove);
      window.removeEventListener('popstate', onMove);
    };
  }, [league]);

  // After the new screen is laid out; its parts may still be growing, so try for a moment.
  useLayoutEffect(() => {
    if (!target) return;
    let frame = 0;
    const until = performance.now() + 2000;
    // The reader's own scroll ends the attempt: their hand wins over our memory.
    const stop = () => cancelAnimationFrame(frame);
    const apply = () => {
      window.scrollTo({ top: target.top });
      if (Math.abs(window.scrollY - target.top) > 2 && performance.now() < until)
        frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    return () => {
      stop();
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  }, [target]);

  return route;
}

export function navigate(route: Route) {
  goTo(routeHash(route));
}

/**
 * For a link to one of the rooms: pressed in the room itself it leads to the top of the page,
 * where the address alone would do nothing.
 */
export function toTop(e: MouseEvent<HTMLAnchorElement>) {
  if (e.currentTarget.hash !== window.location.hash || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
}

/** Moves to an address in the site (a `#/...` hash). */
export function goTo(hash: string) {
  window.location.hash = hash;
}
