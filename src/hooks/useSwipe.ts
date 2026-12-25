import { useRef, type TouchEvent } from 'react';
import { swipeOf } from '../domain/swipe';

/** Handlers for an element that a finger swipes aside; two fingers and windows are left alone. */
export function useSwipe(onSwipe: (to: 'left' | 'right') => void) {
  const start = useRef<{ x: number; y: number; at: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      const touch = e.touches[0];
      const inWindow = e.target instanceof Element && e.target.closest('dialog');
      start.current =
        touch && e.touches.length === 1 && !inWindow
          ? { x: touch.clientX, y: touch.clientY, at: e.timeStamp }
          : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      const from = start.current;
      start.current = null;
      if (!touch || !from) return;
      const to = swipeOf({
        x: from.x,
        y: from.y,
        toX: touch.clientX,
        toY: touch.clientY,
        ms: e.timeStamp - from.at,
        width: window.innerWidth,
      });
      if (to) onSwipe(to);
    },
  };
}
