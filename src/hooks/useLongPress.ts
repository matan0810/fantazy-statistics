import { useEffect } from 'react';

/** What the browser offers to copy or save when a finger rests on it. */
const PRESSED = 'a[href^="#"], button, img, svg';
/** Pictures that are there to be kept, such as the proof of a season. */
const KEPT = 'dialog img';

/**
 * A finger that rests on a trophy or a line means nothing here, so the phone's own menu (copy the
 * link, save the picture) stays closed. A mouse keeps its menu, and so do links that lead out and
 * text. An iPhone is told by `-webkit-touch-callout` in global.css.
 */
export function useLongPress() {
  useEffect(() => {
    let finger = false;
    const down = (e: PointerEvent) => {
      finger = e.pointerType === 'touch';
    };
    const stop = (e: Event) => {
      const on = e.target instanceof Element ? e.target : null;
      if (finger && on?.closest(PRESSED) && !on.closest(KEPT)) e.preventDefault();
    };
    document.addEventListener('pointerdown', down, { passive: true });
    document.addEventListener('contextmenu', stop);
    document.addEventListener('dragstart', stop);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('contextmenu', stop);
      document.removeEventListener('dragstart', stop);
    };
  }, []);
}
