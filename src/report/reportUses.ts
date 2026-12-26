import { dayOfUse, type Use } from '../../shared/usage';
import { SAVED } from '../saved';
import { asksNotToCount, parseCounted, type Counted } from './counted';
import { save, saved, tell } from './device';

/** Tells the server what this device did today for the first time: never who. */
export async function reportUses(uses: readonly Use[]): Promise<void> {
  if (!navigator.onLine || asksNotToCount(navigator)) return;
  const day = dayOfUse(Date.now());
  const none: Counted = { day, uses: [] };
  const counted = saved(SAVED.counted, none, (raw) => parseCounted(raw, day));
  const fresh = uses.filter((use) => !counted.uses.includes(use));
  if (!fresh.length) return;
  if (save(SAVED.counted, { day, uses: [...counted.uses, ...fresh] }))
    await tell('/uses', { uses: fresh });
}
