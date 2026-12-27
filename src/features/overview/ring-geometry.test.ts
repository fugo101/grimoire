import { describe, expect, it } from "vitest";
import { point, ringBands } from "./ring-geometry";

const items = (...totals: number[]) =>
  totals.map((total, i) => ({ id: `p${i}`, total }));
const bands = (...totals: number[]) =>
  ringBands(
    items(...totals),
    totals.reduce((n, x) => n + x, 0)
  );

describe("point", () => {
  it("runs clockwise from noon around the middle of the square", () => {
    expect(point(0, 100)).toEqual([180, 80]);
    expect(point(0.25, 100)).toEqual([280, 180]);
  });
});

describe("ringBands", () => {
  it("gives each Purpose exactly its share, end to end around the ring", () => {
    const list = bands(500, 300, 150, 40, 10);
    expect(list.map((b) => b.share)).toEqual([0.5, 0.3, 0.15, 0.04, 0.01]);
    list.forEach((band, i) => {
      expect(band.start + band.share).toBeCloseTo(list[i + 1]?.start ?? 1, 12);
    });
    expect(list[0].path).toBe("M180,27A153,153 0 0 1 180,333");
  });

  it("takes the long way round past half", () => {
    expect(bands(3, 1)[0].path).toBe("M180,27A153,153 0 1 1 27,180");
  });

  it("narrows each side of a cut on its own, so a sliver keeps its arc", () => {
    // 999 to 1: the sliver gives 0.175 of a unit, its neighbour the full 2.
    const [big, sliver] = bands(999, 1);
    expect(big.join!.width).toBe(2.175);
    expect(sliver.join!.width).toBe(2.175);
    // At noon the cut reaches 0.175 back into the sliver, 2 into the band.
    expect(big.join!.d).toBe("M180.913,52L180.913,4");
  });

  it("labels up to three bands, each of at least nine percent", () => {
    const labelled = (...totals: number[]) =>
      bands(...totals).map((b) => b.label !== null);
    expect(labelled(40, 30, 20, 10)).toEqual([true, true, true, false]);
    expect(labelled(91, 9)).toEqual([true, true]);
    expect(labelled(92, 8)).toEqual([true, false]);
  });

  it("writes a band past half at the foot of the ring", () => {
    expect(bands(6, 4)[0].label).toEqual({ left: 50, top: 88.611 });
  });

  it("draws one uncut ring for one Purpose, and nothing for none", () => {
    const [only] = bands(9);
    expect(only).toMatchObject({ share: 1, path: null, join: null });
    expect(ringBands([], 0)).toEqual([]);
  });
});
