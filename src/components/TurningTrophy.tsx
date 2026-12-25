import { useRef } from 'react';
import type { CompetitionId } from '../../shared/types';
import { SPIN_FRAME, SPINS } from '../domain/spin';
import { useTurn } from '../hooks/useTurn';
import { useLook } from '../look/look';
import { spinSheet, useArt } from '../ui/art';
import styles from './TurningTrophy.module.css';

/** A trophy that turns when it is dragged aside. What it stands in may still be pressed. */
export function TurningTrophy({ competition }: { competition: CompetitionId }) {
  const { trophy } = useArt();
  const look = useLook();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { box, handlers } = useTurn<HTMLSpanElement>({
    sheet: spinSheet(look, competition),
    spin: SPINS[competition],
    showsOff: true,
    paint: (sheet, n) => {
      const { width, height, columns } = SPIN_FRAME;
      const context = canvas.current?.getContext('2d');
      const [x, y] = [(n % columns) * width, Math.floor(n / columns) * height];
      context?.clearRect(0, 0, width, height);
      context?.drawImage(sheet, x, y, width, height, 0, 0, width, height);
    },
  });
  return (
    <span ref={box} className={`${styles.trophy} metal`} {...handlers}>
      <img src={trophy[competition]} width={520} height={585} alt="" loading="lazy" />
      <canvas ref={canvas} width={SPIN_FRAME.width} height={SPIN_FRAME.height} aria-hidden="true" />
    </span>
  );
}
