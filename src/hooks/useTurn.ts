import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { pictureAt, restNear, showing, SPIN_FRAME, within, type Spin } from '../domain/spin';

/** Pixels of a finger's way for each picture of the turn. */
const STEP_PX = 8;
/** Further than this it is a turn, and no press. */
const SLACK_PX = 6;
const SHOW_MS = 2200;
const SETTLE_MS = 700;

/**
 * Turns a trophy drawn on a canvas. It shows itself off once, when it first comes into view, and
 * then follows a finger or a mouse that drags it aside; let go, it comes back to rest. At rest
 * the still picture under it is seen, which is sharper. The pictures are fetched only when the
 * trophy is in view.
 */
export function useTurn(sheet: string, spin: Spin) {
  const box = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const at = useRef(spin.rest);
  const frame = useRef(0);
  const shown = useRef(false);
  const drag = useRef<{ x: number; y: number; from: number; turning: boolean } | null>(null);
  const turned = useRef(false);

  const draw = (place: number) => {
    at.current = place;
    const { width, height, columns } = SPIN_FRAME;
    const context = canvas.current?.getContext('2d');
    if (!context || !image.current) return;
    const n = pictureAt(spin, place);
    const [x, y] = [(n % columns) * width, Math.floor(n / columns) * height];
    context.clearRect(0, 0, width, height);
    context.drawImage(image.current, x, y, width, height, 0, 0, width, height);
    if (box.current) box.current.dataset.turning = '';
  };

  const play = (ms: number, place: (part: number) => number) => {
    cancelAnimationFrame(frame.current);
    let start: number | undefined;
    const next = (now: number) => {
      start ??= now;
      const part = Math.min(1, (now - start) / ms);
      draw(place(part));
      if (part < 1) frame.current = requestAnimationFrame(next);
      else delete box.current?.dataset.turning;
    };
    frame.current = requestAnimationFrame(next);
  };

  const settle = () => {
    const from = at.current;
    const to = restNear(spin, from);
    play(SETTLE_MS, (part) => from + (to - from) * (1 - (1 - part) ** 3));
  };

  const showOff = useRef<(() => void) | null>(null);
  useEffect(() => {
    showOff.current = () => play(SHOW_MS, (part) => showing(spin, part));
  });

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let gone = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const next = new Image();
        next.src = sheet;
        next.decode().then(
          () => {
            if (gone) return;
            image.current = next;
            const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!shown.current && !still) showOff.current?.();
            shown.current = true;
          },
          // With no connection the trophy simply stands still.
          () => undefined,
        );
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      gone = true;
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      image.current = null;
      delete el.dataset.turning;
    };
  }, [sheet]);

  const end = () => {
    if (drag.current?.turning) settle();
    drag.current = null;
  };
  return {
    box,
    canvas,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        turned.current = false;
        if (e.isPrimary && e.button === 0)
          drag.current = { x: e.clientX, y: e.clientY, from: at.current, turning: false };
      },
      onPointerMove: (e: PointerEvent) => {
        const now = drag.current;
        if (!now || !image.current || !e.isPrimary) return;
        const far = Math.abs(e.clientX - now.x);
        if (!now.turning) {
          if (far < SLACK_PX || far < Math.abs(e.clientY - now.y)) return;
          now.turning = turned.current = true;
          // Where it is now, wherever its own turn has brought it meanwhile.
          now.from = at.current;
          now.x = e.clientX;
          cancelAnimationFrame(frame.current);
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        draw(within(spin, now.from + (e.clientX - now.x) / STEP_PX));
      },
      onPointerUp: end,
      onPointerCancel: end,
      // Leaving before it is a turn: the press went elsewhere.
      onPointerLeave: () => {
        if (!drag.current?.turning) drag.current = null;
      },
      onClickCapture: (e: MouseEvent) => {
        if (turned.current) e.preventDefault();
      },
      onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
    },
  };
}
