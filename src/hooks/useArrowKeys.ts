import { useEffect, useEffectEvent } from 'react';

/** The left and right arrow keys, except where they already mean something: a field, a window. */
export function useArrowKeys(step: (to: 'left' | 'right') => boolean) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      (e.target instanceof Element && e.target.closest('input, textarea, dialog'))
    )
      return;
    const to = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : null;
    if (to && step(to)) e.preventDefault();
  });
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
