import type { CompetitionId } from '../../shared/types';

/** One picture of a trophy as it turns; art/spins.py draws them side by side in a sheet. */
export const SPIN_FRAME = { width: 360, height: 405, columns: 6 };

/** Where a picture of the turn is in its sheet, when each is this large. */
export const inSheet = (n: number, frame: { width: number; height: number }) => ({
  x: (n % SPIN_FRAME.columns) * frame.width,
  y: Math.floor(n / SPIN_FRAME.columns) * frame.height,
});

export interface Spin {
  /** How many pictures there are. */
  steps: number;
  /** The one that is the trophy at rest. */
  rest: number;
  /** Turns to each side and back, and not all the way round: it has a plain back. */
  swings: boolean;
}

const TURN: Spin = { steps: 24, rest: 0, swings: false };

export const SPINS: Record<CompetitionId, Spin> = {
  ucl: TURN,
  euro: TURN,
  'world-cup': { steps: 36, rest: 0, swings: false },
  'ligat-haal': { steps: 13, rest: 6, swings: true },
};

/** Keeps a trophy that only swings from going past its last picture. */
export const within = ({ swings, steps }: Spin, at: number) =>
  swings ? Math.min(steps - 1, Math.max(0, at)) : at;

/** Which picture shows a place in the turn; the turn goes on for ever either way. */
export function pictureAt(spin: Spin, at: number): number {
  const n = Math.round(within(spin, at));
  return ((n % spin.steps) + spin.steps) % spin.steps;
}

/** The nearest place in the turn where the trophy looks as it does at rest. */
export const restNear = ({ swings, steps, rest }: Spin, at: number) =>
  swings ? rest : Math.round((at - rest) / steps) * steps + rest;

/** Where a trophy is, a part (0 to 1) of the way through showing itself off once. */
export function showing(spin: Spin, part: number): number {
  const eased = part < 0.5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2;
  return spin.swings
    ? spin.rest + Math.sin(eased * 2 * Math.PI) * spin.rest
    : spin.rest + eased * spin.steps;
}
