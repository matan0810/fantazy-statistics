import { useEffect, useLayoutEffect, useMemo, useState, type MouseEvent } from 'react';
import type { League } from '../../shared/types';
import { parseRoute, routeHash, type Route } from '../domain/routes';
import {
  entryOf,
  nextOrigin,
  NO_ORIGIN,
  originOf,
  withEntry,
  withOrigin,
  type Origin,
} from './historyEntry';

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

/** The address on the page now: by the time a move is heard of, the browser shows the next one. */
let address = window.location.hash;

/** Changes the address in place, keeping the entry (and so its saved place). */
export function replaceAddress(hash: string) {
  address = hash;
  window.history.replaceState(window.history.state, '', hash);
}

const REPLACED = 'pantheon:replaced';
const MOVED = 'pantheon:moved';

/** Opens a page in place of this entry: from a window over the page, whose entry it takes. */
export function moveInPlace(hash: string) {
  window.history.replaceState(null, '', hash);
  window.dispatchEvent(new Event(MOVED));
}

interface Place {
  hash: string;
  /** The page the reader came from. */
  origin: Origin;
}

const placeNow = (): Place => ({
  hash: window.location.hash,
  origin: originOf(window.history.state) ?? NO_ORIGIN,
});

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
export function useRoute(league: League): { route: Route; origin: Origin } {
  const [{ hash, origin }, setPlace] = useState(placeNow);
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
    let origin = placeNow().origin;
    // Said even when there is none, so that an entry with nothing said is a new one.
    window.history.replaceState(withOrigin(window.history.state, origin), '');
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
      const walk = shown === 'season' && route.name === 'season';
      origin = originOf(window.history.state) ?? nextOrigin({ hash: address, origin }, walk);
      window.history.replaceState(withOrigin(window.history.state, origin), '');
      address = window.location.hash;
      shown = route.name;
      setPlace(placeNow());
      if (saved !== undefined) setTarget({ top: saved });
      else if (!walk) setTarget({ top: 0 });
    };
    const onReplace = () =>
      setPlace((place) => (place.hash === window.location.hash ? place : placeNow()));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener(REPLACED, onReplace);
    window.addEventListener('hashchange', onMove);
    window.addEventListener('popstate', onMove);
    window.addEventListener(MOVED, onMove);
    // A move made between the first drawing and this moment was heard by no one.
    address = window.location.hash;
    window.dispatchEvent(new Event(REPLACED));
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener(REPLACED, onReplace);
      window.removeEventListener('hashchange', onMove);
      window.removeEventListener('popstate', onMove);
      window.removeEventListener(MOVED, onMove);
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

  return { route, origin };
}

export function navigate(route: Route) {
  goTo(routeHash(route));
}

/** A press that asks the browser for a new tab or window, and is left to it. */
export const opensElsewhere = (e: MouseEvent) => e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;

/**
 * For a link to one of the rooms: pressed in the room itself it leads to the top of the page,
 * where the address alone would do nothing.
 */
export function toTop(e: MouseEvent<HTMLAnchorElement>) {
  if (e.currentTarget.hash !== window.location.hash || opensElsewhere(e)) return;
  e.preventDefault();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
}

/** Moves to an address in the site (a `#/...` hash). */
export function goTo(hash: string) {
  window.location.hash = hash;
}
