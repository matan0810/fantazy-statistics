import { useEffect, useState } from 'react';

/** Until the last line and its dots are in, in milliseconds. */
const DRAWING_MS = 3200;

/**
 * Whether the lines have finished drawing themselves, which they do once for each competition. The
 * one that stands out moves to the top of the drawing, and a moved line would begin again: under a
 * sliding finger it would never be seen. So once one does, all are whole.
 */
export function useDrawn(competition: string, shown: boolean, busy: boolean): boolean {
  const [drawnOf, setDrawnOf] = useState<string | null>(null);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setDrawnOf(competition), busy ? 0 : DRAWING_MS);
    return () => clearTimeout(timer);
  }, [shown, busy, competition]);
  return busy || drawnOf === competition;
}
