import { useEffect } from 'react';
import { lightAt } from './pointerLight';

/** What answers to the pointer: see src/styles/interaction.css. */
const ANSWERS = '.lit, .shine';

/**
 * Tells the thing under the pointer where the pointer is, for its light and its turn. One
 * listener for the whole page, at most once a frame. A finger counts from the moment it lands.
 */
export function usePointerLight() {
  useEffect(() => {
    let frame = 0;
    const follow = ({ target, clientX, clientY }: PointerEvent) => {
      cancelAnimationFrame(frame);
      const over = target instanceof Element ? target.closest<HTMLElement>(ANSWERS) : null;
      if (!over) return;
      frame = requestAnimationFrame(() => {
        // Measured by the link, not by the metal in it, whose own box moves as it turns.
        const link = over.getBoundingClientRect();
        const metal = over.querySelector<HTMLElement>('.metal');
        const height = metal ? metal.offsetHeight : link.height;
        const box = { left: link.left, top: link.top, width: link.width, height };
        for (const [name, value] of Object.entries(lightAt(box, clientX, clientY)))
          over.style.setProperty(name, value);
      });
    };
    // Safari on a phone shows :active only on a page that listens for touches.
    const touch = () => undefined;
    document.addEventListener('pointermove', follow, { passive: true });
    document.addEventListener('pointerdown', follow, { passive: true });
    document.addEventListener('touchstart', touch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', follow);
      document.removeEventListener('pointerdown', follow);
      document.removeEventListener('touchstart', touch);
    };
  }, []);
}
