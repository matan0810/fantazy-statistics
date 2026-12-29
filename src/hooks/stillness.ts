import { useMediaQuery } from './useMediaQuery';

/** Whoever asked their device for less movement. */
const LESS = '(prefers-reduced-motion: reduce)';

export const wantsStill = () => window.matchMedia(LESS).matches;
export const useStill = () => useMediaQuery(LESS);
