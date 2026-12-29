import type { Season } from '../../shared/types';
import { useArrowKeys } from './useArrowKeys';
import { useSwipe } from './useSwipe';

/**
 * The seasons on either side of one, of a list that is newest first, and the ways to them. Time
 * runs from left to right in both languages, as in the chart of the seasons: the left arrow leads
 * to the earlier one, and a finger draws the later one in from the right.
 */
export function useBeside(seasons: readonly Season[], id: number, go: (id: number) => void) {
  const at = seasons.findIndex((s) => s.id === id);
  const later = at < 0 ? undefined : seasons[at - 1];
  const earlier = at < 0 ? undefined : seasons[at + 1];
  const step = (to: Season | undefined) => {
    if (to) go(to.id);
    return to !== undefined;
  };
  useArrowKeys((to) => step(to === 'left' ? earlier : later));
  const swipe = useSwipe((to) => step(to === 'left' ? later : earlier));
  return { earlier, later, /** The handlers of what the finger draws aside. */ swipe };
}
