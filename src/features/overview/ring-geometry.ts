/**
 * Where every part of the month's ring goes. Pure numbers, no markup, so the
 * claim the drawing makes, that each band's length is its share of the total,
 * can be tested without rendering it.
 *
 * The plane is 360 square. Angles are in turns, clockwise from noon.
 */

export const RING = { centre: 180, radius: 153, width: 42 };

/** Where a band's percentage is written: just inside the middle of it. */
const LABEL_RADIUS = 139;
/** Only the first three bands, and only one long enough to hold it. */
const LABELLED = { bands: 3, share: 0.09 };

export type RingBand = {
  id: string;
  /** Turns, `start` to `start + share`. */
  start: number;
  share: number;
  /** Null when the band is the whole ring, which is drawn as a circle. */
  path: string | null;
  /** The card-colour cut where this band meets the one before it. */
  join: { d: string; width: number } | null;
  /** In percent of the ring's box. */
  label: { left: number; top: number } | null;
};

/**
 * Rounded because `Math.sin` may differ in its last digits between the server
 * and the reader's browser, which React would report as a hydration mismatch.
 */
function round(n: number): number {
  return Math.round(n * 1000) / 1000 + 0;
}

export function point(turn: number, radius: number): [number, number] {
  const angle = turn * 2 * Math.PI;
  return [
    round(RING.centre + radius * Math.sin(angle)),
    round(RING.centre - radius * Math.cos(angle)),
  ];
}

/**
 * Bands in the order given, which is largest first. The running sum is kept in
 * đồng and divided once, so the ends meet instead of drifting apart.
 */
export function ringBands(
  items: { id: string; total: number }[],
  total: number
): RingBand[] {
  if (total <= 0) return [];
  let before = 0;
  return items.map((item, i) => {
    const start = before / total;
    before += item.total;
    const end = before / total;
    const share = item.total / total;
    const whole = share === 1;
    const previous = (items.at(i - 1)?.total ?? 0) / total;

    // A band past half is labelled at the foot of the ring; a large first one
    // near noon rather than far round to the side; the rest in the middle.
    const at =
      share > 0.55 ? 0.5 : i === 0 && share > 0.16 ? 0.09 : (start + end) / 2;
    const [x, y] = point(at, LABEL_RADIUS);

    return {
      id: item.id,
      start,
      share,
      path: whole
        ? null
        : `M${point(start, RING.radius)}A${RING.radius},${RING.radius} 0 ${
            share > 0.5 ? 1 : 0
          } 1 ${point(end, RING.radius)}`,
      join: whole ? null : join(start, previous, share),
      label:
        i < LABELLED.bands && share >= LABELLED.share
          ? { left: round(x / 3.6), top: round(y / 3.6) }
          : null,
    };
  });
}

/**
 * Each side of a cut takes at most 2 units, and less from a band too short to
 * give that, so a sliver next to it keeps its true arc.
 */
function join(start: number, previous: number, share: number) {
  const left = Math.min(2, 175 * previous);
  const right = Math.min(2, 175 * share);
  const shift = (right - left) / 2;
  const angle = start * 2 * Math.PI;
  const end = (radius: number) => {
    const [x, y] = point(start, radius);
    return [
      round(x + shift * Math.cos(angle)),
      round(y + shift * Math.sin(angle)),
    ];
  };
  return { d: `M${end(128)}L${end(176)}`, width: round(left + right) };
}
