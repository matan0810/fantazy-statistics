import { useEffect, useRef, type CSSProperties } from 'react';
import { heroSpot, type HeroTrophy as Id } from '../../domain/heroSpots';
import { SPINS } from '../../domain/spin';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTurn } from '../../hooks/useTurn';
import { useI18n } from '../../i18n/context';
import { useLook } from '../../look/look';
import { PeekLink } from '../../peek/PeekLink';
import { spinSheet } from '../../ui/art';
import { paintTurn } from './heroPaint';
import styles from './HeroTrophies.module.css';

interface Props {
  id: Id;
  /** The season its holder won it in. */
  href: string;
  picked: boolean;
  onPick: (id: Id) => void;
}

/**
 * One trophy of the hero picture. A mouse over it turns it and names its holder, and a press
 * opens the season; a finger does the first with one tap and the second with another.
 */
export function HeroTrophy({ id, href, picked, onPick }: Props) {
  const { t } = useI18n();
  const look = useLook();
  const layout = useMediaQuery('(max-width: 800px)') ? 'phone' : 'wide';
  const spot = heroSpot(layout, id);
  const canvas = useRef<HTMLCanvasElement>(null);
  const firstTap = useRef(false);
  const { box, handlers, stop, turnOnce } = useTurn<HTMLSpanElement>({
    sheet: spinSheet(look, `hero-${layout}-${id}`),
    spin: SPINS[id],
    mirrored: t.dir === 'ltr',
    onTurn: () => onPick(id),
    paint: (sheet, n) => canvas.current && paintTurn(canvas.current, sheet, n, spot),
  });
  // One at a time: their pictures overlap.
  useEffect(() => {
    if (!picked) stop();
  }, [picked, stop]);

  const answer = () => {
    onPick(id);
    void turnOnce();
  };
  const place: CSSProperties = {
    left: `${(spot.x / spot.width) * 100}%`,
    top: `${(spot.y / spot.height) * 100}%`,
    width: `${(spot.w / spot.width) * 100}%`,
    height: `${(spot.h / spot.height) * 100}%`,
  };
  return (
    <span ref={box} className={styles.turning}>
      <canvas ref={canvas} style={place} width={spot.frame.w} height={spot.frame.h} />
      <PeekLink
        {...handlers}
        className={styles.trophy}
        data-trophy={id}
        href={href}
        draggable={false}
        aria-label={t.competition[id]}
        onFocus={() => onPick(id)}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') answer();
        }}
        onPointerDown={(e) => {
          firstTap.current = e.pointerType !== 'mouse' && !picked;
          handlers.onPointerDown(e);
        }}
        onClickCapture={(e) => {
          handlers.onClickCapture(e);
          if (!firstTap.current || e.detail === 0 || e.defaultPrevented) return;
          e.preventDefault();
          answer();
        }}
      />
    </span>
  );
}
