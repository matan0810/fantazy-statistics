export type Place = 1 | 2 | 3;

/** Left to right, as a podium is built: second, first, third. */
export const PODIUM_ORDER: readonly Place[] = [2, 1, 3];

/**
 * The three slots of a podium in build order, each with its entry or undefined: some old
 * seasons have only a champion, or only the first two, on record.
 */
export function podiumSlots<T extends { place: Place }>(
  entries: readonly T[],
): { place: Place; entry: T | undefined }[] {
  return PODIUM_ORDER.map((place) => ({ place, entry: entries.find((e) => e.place === place) }));
}
