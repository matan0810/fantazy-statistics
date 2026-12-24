import { useSyncExternalStore } from 'react';

/** How the site looks: marble in daylight, or the dark gallery. */
export type Look = 'light' | 'dark';

/** Also read by public/look.js, before the page is drawn. */
export const LOOK_KEY = 'hall-of-fame:look';

const listeners = new Set<() => void>();
const root = () => document.documentElement;

export const currentLook = (): Look => (root().dataset.look === 'dark' ? 'dark' : 'light');

/** The browser's own bars take the page's colour. */
function colourBars() {
  const ink = getComputedStyle(root()).getPropertyValue('--ink').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ink);
}

export function setLook(look: Look) {
  if (look === 'dark') root().dataset.look = 'dark';
  else delete root().dataset.look;
  try {
    localStorage.setItem(LOOK_KEY, JSON.stringify(look));
  } catch {
    // Remembering is best-effort; the page still changes.
  }
  colourBars();
  listeners.forEach((changed) => changed());
}

function subscribe(changed: () => void) {
  colourBars();
  listeners.add(changed);
  return () => listeners.delete(changed);
}

export const useLook = () => useSyncExternalStore(subscribe, currentLook);
