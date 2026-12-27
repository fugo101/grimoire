import { describe, expect, it } from "vitest";
import {
  PINNED_BELOW,
  arc,
  point,
  sealBands,
  sealStrokes,
} from "./seal-geometry";

const items = (...totals: number[]) =>
  totals.map((total, i) => ({ id: `p${i}`, total }));
const sum = (list: { total: number }[]) =>
  list.reduce((n, x) => n + x.total, 0);

describe("sealBands", () => {
  it("gives each Purpose exactly its share, end to end around the ring", () => {
    const list = items(500, 300, 150, 40, 10);
    const bands = sealBands(list, sum(list));
    expect(bands.map((b) => b.share)).toEqual([0.5, 0.3, 0.15, 0.04, 0.01]);
    expect(bands[0].start).toBe(0);
    bands.forEach((band, i) => {
      const end = bands[i + 1]?.start ?? 1;
      expect(band.start + band.share).toBeCloseTo(end, 12);
    });
  });

  it("pins only the flowers that do not fit, and never moves their band", () => {
    const list = items(975, 15, 10);
    const [big, ...small] = sealBands(list, sum(list));
    expect(big.pin).toBeNull();
    for (const band of small) {
      expect(band.share).toBeLessThan(PINNED_BELOW);
      expect(band.pin).not.toBeNull();
    }
    // Far enough apart not to overlap, in the ranking's order.
    expect(small[1].pin! - small[0].pin!).toBeCloseTo(0.042, 12);
    expect(small[0].start).toBe(0.975);
  });

  it("draws one uncut ring for one Purpose, and nothing for none", () => {
    expect(sealBands(items(9), 9)).toEqual([
      { id: "p0", start: 0, share: 1, pin: null, gap: 0 },
    ]);
    expect(sealBands([], 0)).toEqual([]);
  });
});

describe("sealStrokes", () => {
  it.each([1, 5, 38, 230])("has one stroke for each of %i", (count) => {
    const strokes = sealStrokes(count);
    expect(strokes).toHaveLength(count);
    expect(strokes.filter((s) => s.long)).toHaveLength(Math.ceil(count / 5));
    expect(new Set(strokes.map((s) => s.at)).size).toBe(count);
    expect(Math.max(...strokes.map((s) => s.at))).toBeLessThan(1);
  });
});

describe("arc", () => {
  it("runs clockwise from noon and takes the long way past half", () => {
    expect(point(0, 100)).toBe("0,-100");
    expect(point(0.25, 100)).toBe("100,0");
    expect(arc(0, 0.25, 100)).toBe("M0,-100A100,100 0 0 1 100,0");
    expect(arc(0, 0.75, 100)).toBe("M0,-100A100,100 0 1 1 -100,0");
  });
});
