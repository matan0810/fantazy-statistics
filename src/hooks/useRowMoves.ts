import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * When the rows of a table change places, each one slides from where it was. `order` is the
 * rows' ids in their new order; every `<tr>` carries its own in `data-id`.
 */
export function useRowMoves(body: RefObject<HTMLTableSectionElement | null>, order: string) {
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = new Map<string, number>();
    for (const row of body.current?.rows ?? []) {
      const id = row.dataset.id ?? '';
      const top = row.offsetTop;
      const before = tops.current.get(id);
      now.set(id, top);
      if (still || before === undefined || before === top) continue;
      row.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], {
        duration: 620,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
    }
    tops.current = now;
  }, [body, order]);
}
