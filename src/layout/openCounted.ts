const OPEN = 'hall:open-counted';

/** Opens the header's menu on the competitions counted, from anywhere on the page. */
export const openCounted = () => window.dispatchEvent(new Event(OPEN));

export function onOpenCounted(act: () => void) {
  window.addEventListener(OPEN, act);
  return () => window.removeEventListener(OPEN, act);
}
