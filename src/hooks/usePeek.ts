import { useSyncExternalStore, type MouseEvent } from 'react';
import { peekOf, withPeek } from './historyEntry';
import { moveInPlace, opensElsewhere } from './useRoute';

/**
 * A look at a player or a season in a window over the page, without leaving it. The window is a
 * history entry of its own at the same address, so the phone's back closes it and stays.
 */
const PEEKED = 'hall:peeked';
/** Going back takes the browser a moment, and a second press must not go back twice. */
let closing = false;

function openPeek(hash: string) {
  if (peekOf(window.history.state)) return;
  window.history.pushState(withPeek(window.history.state, hash), '');
  window.dispatchEvent(new Event(PEEKED));
}

export function closePeek() {
  if (closing || !peekOf(window.history.state)) return;
  closing = true;
  window.history.back();
}

/** For a link that is peeked at when pressed. It is still a link: a new tab opens its page. */
export function peekAt(e: MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || opensElsewhere(e)) return;
  e.preventDefault();
  openPeek(e.currentTarget.hash);
}

/** For the whole row around such a link: a press beside the link opens it too. */
export const peekFrom = (hash: string) => (e: MouseEvent) => {
  if (!e.defaultPrevented && !opensElsewhere(e)) openPeek(hash);
};

/** From the window to the page itself, which takes the window's entry: back skips the window. */
export function followPeek(e: MouseEvent<HTMLAnchorElement>) {
  if (opensElsewhere(e)) return;
  e.preventDefault();
  moveInPlace(e.currentTarget.hash);
  window.dispatchEvent(new Event(PEEKED));
}

function subscribe(changed: () => void) {
  const onMove = () => {
    closing = false;
    changed();
  };
  window.addEventListener('popstate', onMove);
  window.addEventListener('hashchange', onMove);
  window.addEventListener(PEEKED, onMove);
  return () => {
    window.removeEventListener('popstate', onMove);
    window.removeEventListener('hashchange', onMove);
    window.removeEventListener(PEEKED, onMove);
  };
}

/** The address peeked at now, or null. */
export const usePeek = () => useSyncExternalStore(subscribe, () => peekOf(window.history.state));
