import type { CompetitionId } from '../../shared/types';
import { SPIN_FRAME, SPINS } from '../domain/spin';
import { useTurn } from '../hooks/useTurn';
import { useLook } from '../look/look';
import { useArt } from '../ui/art';
import styles from './TurningTrophy.module.css';

/** A trophy that turns when it is dragged aside. What it stands in may still be pressed. */
export function TurningTrophy({ competition }: { competition: CompetitionId }) {
  const { trophy } = useArt();
  const look = useLook();
  const sheet = `${import.meta.env.BASE_URL}spins/${look}/${competition}.webp`;
  const { box, canvas, handlers } = useTurn(sheet, SPINS[competition]);
  return (
    <span ref={box} className={`${styles.trophy} metal`} {...handlers}>
      <img src={trophy[competition]} width={520} height={585} alt="" loading="lazy" />
      <canvas ref={canvas} width={SPIN_FRAME.width} height={SPIN_FRAME.height} aria-hidden="true" />
    </span>
  );
}
