import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { indexAt, type Frame } from './geometry';
import { atRest, move, press, release } from './gesture';
import { isZoomed, zoomView, type View } from './zoom';

/** What touched the chart last, and whether it was dragged: neither a drag nor a finger clicks a dot. */
export type Pressed = 'mouse' | 'touch' | 'drag';

interface Options {
  svg: RefObject<SVGSVGElement | null>;
  frame: Frame;
  columns: number;
  setView: (view: View) => void;
  /** A finger is on the whole chart: slid along it, or lifted from where it was put. */
  onFinger: (x: number, y: number, how: 'slide' | 'tap') => void;
}

/**
 * The chart under a mouse or fingers: a drag pans what is zoomed, two fingers zoom, and so do the
 * wheel with Ctrl and a double click. A finger on a chart that is not zoomed slides along it.
 */
export function useZoomPan({ svg, frame, columns, setView, onFinger }: Options) {
  const gesture = useRef(atRest(frame.view));
  /** A finger or a pen: neither can point at a dot without pressing. */
  const byTouch = useRef(false);
  const canZoom = columns > 3;

  const at = (e: { clientX: number; clientY: number }) => {
    const box = svg.current?.getBoundingClientRect();
    return { x: e.clientX - (box?.left ?? 0), y: e.clientY - (box?.top ?? 0) };
  };

  const zoomAt = (e: { clientX: number; clientY: number }, factor: number) => {
    if (canZoom) setView(zoomView(frame.view, factor, indexAt(frame, at(e).x), columns));
  };

  // Ctrl+wheel and trackpad pinch (which browsers send as a wheel with ctrlKey).
  // A native listener: React's wheel handler is passive and could not stop the page zoom.
  useEffect(() => {
    const el = svg.current;
    if (!el || !canZoom) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomAt(e, Math.exp(e.deltaY * 0.01));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const onPointerEnd = (e: PointerEvent) => {
    gesture.current = release(gesture.current, e.pointerId);
  };

  return {
    /** How the last press ended, for the click that follows it. */
    pressed: (): Pressed => (byTouch.current ? 'touch' : gesture.current.moved ? 'drag' : 'mouse'),
    onDoubleClick: (e: { clientX: number; clientY: number }) => zoomAt(e, 0.5),
    onPointerDown: (e: PointerEvent) => {
      byTouch.current = e.pointerType !== 'mouse';
      gesture.current = press(gesture.current, e.pointerId, at(e).x, frame.view);
    },
    onPointerMove: (e: PointerEvent) => {
      const before = gesture.current;
      const slides = byTouch.current && !isZoomed(before.view, columns);
      const alone = before.pointers.size === 1;
      if (!before.pointers.has(e.pointerId)) return;
      // With a mouse there is nothing to drag until it is zoomed, and a press may shake.
      if (alone && !slides && !isZoomed(before.view, columns)) return;
      const { x, y } = at(e);
      const now = move(before, e.pointerId, x, frame, columns);
      gesture.current = now;
      if (now.view !== before.view) setView(now.view);
      else if (alone && slides && now.moved) onFinger(x, y, 'slide');
    },
    onPointerUp: (e: PointerEvent) => {
      const { pointers, moved } = gesture.current;
      if (byTouch.current && pointers.size === 1 && !moved) {
        const { x, y } = at(e);
        onFinger(x, y, 'tap');
      }
      onPointerEnd(e);
    },
    onPointerEnd,
  };
}
