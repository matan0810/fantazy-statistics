import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { pictureAt, restNear, showing, within, type Spin } from '../domain/spin';

/** Pixels of a finger's way for each picture of the turn. */
const STEP_PX = 8;
/** Further than this it is a turn, and no press. */
const SLACK_PX = 6;
const SHOW_MS = 2200;
const SETTLE_MS = 700;

const wantsStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Turning {
  /** The address of the pictures of the turn. */
  sheet: string;
  spin: Spin;
  /** Draws one of them, by its number. */
  paint: (sheet: HTMLImageElement, picture: number) => void;
  /** Turns once by itself when it first comes into view. */
  showsOff?: boolean;
  /** The picture is mirrored, and so is the way a finger turns it. */
  mirrored?: boolean;
  /** Called as it begins to turn. */
  onTurn?: () => void;
}

/**
 * Turns a trophy after a finger or a mouse that drags it aside; let go, it comes back to rest.
 * While it turns its box has `data-turning`: at rest the still picture is seen, which is
 * sharper. The pictures are fetched only once they are wanted.
 */
export function useTurn<Box extends HTMLElement>(turning: Turning) {
  const { sheet, spin, showsOff = false, mirrored = false } = turning;
  const box = useRef<Box>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const loading = useRef<Promise<void> | null>(null);
  const at = useRef(spin.rest);
  const frame = useRef(0);
  const drag = useRef<{ x: number; y: number; from: number; turning: boolean } | null>(null);
  const turned = useRef(false);
  const latest = useRef(turning);
  useEffect(() => {
    latest.current = turning;
  });

  const draw = useCallback((place: number) => {
    at.current = place;
    const el = box.current;
    if (!image.current || !el) return;
    const { paint, spin: now, onTurn } = latest.current;
    if (el.dataset.turning === undefined) onTurn?.();
    paint(image.current, pictureAt(now, place));
    el.dataset.turning = '';
  }, []);

  /** To rest at once, wherever it is. */
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    at.current = latest.current.spin.rest;
    delete box.current?.dataset.turning;
  }, []);

  const play = useCallback(
    (ms: number, place: (part: number) => number) => {
      cancelAnimationFrame(frame.current);
      let start: number | undefined;
      const next = (now: number) => {
        start ??= now;
        const part = Math.min(1, (now - start) / ms);
        draw(place(part));
        if (part < 1) frame.current = requestAnimationFrame(next);
        else stop();
      };
      frame.current = requestAnimationFrame(next);
    },
    [draw, stop],
  );

  const load = useCallback(() => {
    loading.current ??= (async () => {
      const next = new Image();
      next.src = sheet;
      await next.decode();
      if (loading.current) image.current = next;
    })().catch(() => {
      // With no connection the trophy simply stands still; the next time asks again.
      loading.current = null;
    });
    return loading.current;
  }, [sheet]);

  /** Shows itself off: once round, unless it is turning already or motion is unwelcome. */
  const turnOnce = useCallback(async () => {
    await load();
    const busy = drag.current?.turning || box.current?.dataset.turning !== undefined;
    if (image.current && !busy && !wantsStill())
      play(SHOW_MS, (part) => showing(latest.current.spin, part));
  }, [load, play]);

  // Other pictures, or none: whatever was turning belongs to the ones before.
  useEffect(
    () => () => {
      loading.current = image.current = null;
      stop();
    },
    [sheet, stop],
  );

  const shown = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!showsOff || !el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        void (shown.current ? load() : turnOnce());
        shown.current = true;
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [showsOff, load, turnOnce]);

  const end = () => {
    if (drag.current?.turning) {
      const from = at.current;
      const to = restNear(spin, from);
      play(SETTLE_MS, (part) => from + (to - from) * (1 - (1 - part) ** 3));
    }
    drag.current = null;
  };
  return {
    box,
    stop,
    turnOnce,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        turned.current = false;
        void load();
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
        const steps = (e.clientX - now.x) / STEP_PX;
        draw(within(spin, now.from + (mirrored ? -steps : steps)));
      },
      onPointerUp: end,
      onPointerCancel: end,
      // Leaving before it is a turn: the press went elsewhere.
      onPointerLeave: () => {
        if (!drag.current?.turning) drag.current = null;
      },
      // The click that ends a turn is not a press. One of the keyboard has no pointer behind it.
      onClickCapture: (e: MouseEvent) => {
        if (turned.current && e.detail > 0) e.preventDefault();
      },
      onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
    },
  };
}
