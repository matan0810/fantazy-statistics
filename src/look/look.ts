import { useSyncExternalStore } from 'react';
import { SAVED } from '../saved';
import { signal } from '../signal';
import { keep } from '../storage';

/** How the site looks: marble in daylight, or the dark gallery. */
export type Look = 'light' | 'dark';

/** The colour of what can be pressed and of the lines, with a ground that suits it. */
export const COLOURS = ['gold', 'blue', 'green', 'wine'] as const;
export type Colour = (typeof COLOURS)[number];

const changed = signal();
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
  remember(SAVED.look, look);
}

export function setColour(colour: Colour) {
  if (colour === 'gold') delete root().dataset.colour;
  else root().dataset.colour = colour;
  remember(SAVED.colour, colour);
}

function remember(key: string, value: string) {
  keep(key, value);
  colourBars();
  changed.tell();
}

function subscribe(listener: () => void) {
  colourBars();
  return changed.subscribe(listener);
}

export const useLook = () => useSyncExternalStore(subscribe, currentLook);
export const useColour = () => useSyncExternalStore(subscribe, currentColour);
