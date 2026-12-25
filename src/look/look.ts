import { useSyncExternalStore } from 'react';

/** How the site looks: marble in daylight, or the dark gallery. */
export type Look = 'light' | 'dark';

/** The colour of what can be pressed and of the lines, with a ground that suits it. */
export const COLOURS = ['gold', 'blue', 'green', 'wine'] as const;
export type Colour = (typeof COLOURS)[number];

/** Also read by public/look.js, before the page is drawn. */
export const LOOK_KEY = 'hall-of-fame:look';
export const COLOUR_KEY = 'hall-of-fame:colour';

const listeners = new Set<() => void>();
const root = () => document.documentElement;

export const currentLook = (): Look => (root().dataset.look === 'dark' ? 'dark' : 'light');

/** The browser's own bars take the page's colour. */
function colourBars() {
  const ink = getComputedStyle(root()).getPropertyValue('--ink').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ink);
}

export const currentColour = (): Colour =>
  COLOURS.find((colour) => colour === root().dataset.colour) ?? 'gold';

export function setLook(look: Look) {
  if (look === 'dark') root().dataset.look = 'dark';
  else delete root().dataset.look;
  keep(LOOK_KEY, look);
}

export function setColour(colour: Colour) {
  if (colour === 'gold') delete root().dataset.colour;
  else root().dataset.colour = colour;
  keep(COLOUR_KEY, colour);
}

function keep(key: string, value: string) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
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
export const useColour = () => useSyncExternalStore(subscribe, currentColour);
