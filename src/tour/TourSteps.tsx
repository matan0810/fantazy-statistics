import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/context';
import { Button } from '../ui/Button';
import { placeCard, type Box } from './place';
import styles from './Tour.module.css';

/** The parts of the page the tour points at, by their `data-tour`; the words are in the strings. */
const STOPS = ['holder', 'seasons', 'players', 'records', 'menu'] as const;
/** The light is a little larger than what it is on. */
const MARGIN = 6;

function boxOf(stop: string): Box | null {
  const rect = document.querySelector(`[data-tour="${stop}"]`)?.getBoundingClientRect();
  if (!rect?.width) return null;
  return {
    left: rect.left - MARGIN,
    top: rect.top - MARGIN,
    width: rect.width + 2 * MARGIN,
    height: rect.height + 2 * MARGIN,
  };
}

interface Props {
  onEnd: () => void;
  /** The last step leads to the menu itself, open on the competitions counted. */
  onMenu: () => void;
}

/** A few short steps over the page itself: each lights one real control and says what it is for. */
export function TourSteps({ onEnd, onMenu }: Props) {
  const { t } = useI18n();
  const [at, setAt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const stop = STOPS[at] ?? 'holder';
  const last = at === STOPS.length - 1;
  const { title, text } = t.tour.steps[stop];

  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    next.current?.focus();
  }, []);

  // Followed frame by frame: the page under it scrolls, turns with the phone and is still arriving.
  useEffect(() => {
    document.querySelector(`[data-tour="${stop}"]`)?.scrollIntoView({ block: 'nearest' });
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const lit = boxOf(stop);
      if (!lit || !light.current || !card.current) return;
      const { offsetWidth: width, offsetHeight: height } = card.current;
      const place = placeCard(lit, { width, height }, { width: innerWidth, height: innerHeight });
      light.current.style.translate = `${lit.left}px ${lit.top}px`;
      light.current.style.width = `${lit.width}px`;
      light.current.style.height = `${lit.height}px`;
      card.current.style.translate = `${place.left}px ${place.top}px`;
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [stop]);

  return (
    <dialog ref={dialog} className={styles.tour} aria-label={t.tour.title} onClose={onEnd}>
      <div ref={light} className={styles.light} />
      <div ref={card} className={styles.card}>
        <div aria-live="polite">
          <p className={styles.count}>{t.tour.count(at + 1, STOPS.length)}</p>
          <h2>{title}</h2>
          <p className={styles.text}>{text}</p>
        </div>
        <div className={styles.actions}>
          <Button
            ref={next}
            variant="primary"
            onClick={last ? onMenu : () => setAt((step) => step + 1)}
          >
            {last ? t.tour.toMenu : t.tour.next}
          </Button>
          {at > 0 && <Button onClick={() => setAt((step) => step - 1)}>{t.tour.back}</Button>}
          <Button variant="quiet" className={styles.skip} onClick={onEnd}>
            {last ? t.tour.done : t.tour.skip}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
