/**
 * Every Purpose has a mark: a number that picks its flower and its colour, the
 * same on every screen. It is the Purpose's place in order of creation, so
 * renaming one, or spending more on it, never repaints it, and a new one never
 * takes a mark in use. It is derived rather than stored; the price is that
 * deleting an unused Purpose moves the ones created after it up by one.
 *
 * No imports but types: both the server queries and the drawings use this.
 */

/** How many flowers and how many `--p*` colours there are. */
export const MARK_COUNT = 17;

/** Adds `mark` to every Purpose, keeping the given order. */
export function withMarks<T extends { id: string; createdAt: string }>(
  purposes: T[]
): (T & { mark: number })[] {
  // `createdAt` is to the second; the id breaks a tie so the order is total.
  const key = (p: T) => `${p.createdAt} ${p.id}`;
  const keys = purposes.map(key).sort();
  const marks = new Map(keys.map((k, i) => [k, i]));
  return purposes.map((p) => ({ ...p, mark: marks.get(key(p)) ?? 0 }));
}

export function markDrawing(mark: number): number {
  return mark % MARK_COUNT;
}

/**
 * Past the last flower the drawings start over, and the colour shifts with
 * each round, so the 18th Purpose shares a shape with the 1st but not a hue.
 */
export function markTone(mark: number): string {
  const round = Math.floor(mark / MARK_COUNT);
  return `var(--p${(mark + round * 5) % MARK_COUNT})`;
}

/** Looks a Purpose's mark up by id; one just deleted falls back to the first. */
export function markLookup(
  purposes: { id: string; mark: number }[]
): (id: string) => number {
  const marks = new Map(purposes.map((p) => [p.id, p.mark]));
  return (id) => marks.get(id) ?? 0;
}
