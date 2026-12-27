/**
 * Where every line of the month's seal goes. Pure numbers, no markup, so the
 * claim the drawing makes — each band's length is its share of the total, each
 * outer stroke is one transaction — can be tested without rendering it.
 *
 * Angles are in turns, clockwise from noon; the centre is the origin. The
 * measurements are the design's (`docs/design/an-thang.md`, "The seal").
 */

/** A share below this has no room for its flower inside the band. */
export const PINNED_BELOW = 0.025;
/** Turn between two neighbouring pinned flowers. */
const PIN_STEP = 0.042;

export type SealBand = {
  id: string;
  /** Turns, `start` to `start + share`. */
  start: number;
  share: number;
  /**
   * Where the flower sits when the band is too short to hold it: beside the
   * end of the ranking, tied back to the band's true middle by a line. Only
   * the label moves, never the band.
   */
  pin: number | null;
  /** Width of the paper gap drawn at `start`; 0 when there is one band. */
  gap: number;
};

/**
 * `bands` in the order given, which is largest first. The running sum is kept
 * in đồng and divided once, so the ends meet instead of drifting apart.
 */
export function sealBands(
  items: { id: string; total: number }[],
  total: number
): SealBand[] {
  if (total <= 0) return [];
  const small = items.filter((x) => x.total / total < PINNED_BELOW);
  const tail = small.reduce((sum, x) => sum + x.total, 0) / total;
  let before = 0;
  return items.map((item, i) => {
    const start = before / total;
    const share = item.total / total;
    before += item.total;
    const previous = (items.at(i - 1)?.total ?? 0) / total;
    const pinned = small.indexOf(item);
    return {
      id: item.id,
      start,
      share,
      pin:
        pinned === -1
          ? null
          : 1 - tail / 2 + (pinned - (small.length - 1) / 2) * PIN_STEP,
      gap:
        items.length === 1 ? 0 : Math.min(2.5, 240 * Math.min(previous, share)),
    };
  });
}

/** One stroke per transaction, in fives, the first of each five longer. */
export function sealStrokes(count: number): { at: number; long: boolean }[] {
  const slots = count + Math.ceil(count / 5) * 0.55;
  return Array.from({ length: count }, (_, i) => ({
    at: (i + 0.55 * Math.floor(i / 5)) / slots,
    long: i % 5 === 0,
  }));
}

/**
 * Rounded because `Math.sin` may differ in its last digits between the server
 * and the reader's browser, which React would report as a hydration mismatch.
 */
export function point(turn: number, radius: number): string {
  const angle = turn * 2 * Math.PI;
  const round = (n: number) => Math.round(n * 1000) / 1000 + 0;
  return `${round(radius * Math.sin(angle))},${round(-radius * Math.cos(angle))}`;
}

export function arc(start: number, share: number, radius: number): string {
  return `M${point(start, radius)}A${radius},${radius} 0 ${
    share > 0.5 ? 1 : 0
  } 1 ${point(start + share, radius)}`;
}
