export const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** The item with the highest score; on a tie, the first of them. */
export const top = <T>(items: T[], score: (item: T) => number): T | undefined =>
  items.reduce<T | undefined>(
    (best, item) => (best === undefined || score(item) > score(best) ? item : best),
    undefined,
  );

/** As `top`, but on a tie the last of them: where the items run in time, the later one. */
export const lastTop = <T>(items: T[], score: (item: T) => number): T | undefined =>
  top([...items].reverse(), score);
