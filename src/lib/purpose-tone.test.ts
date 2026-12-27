import { describe, expect, it } from "vitest";
import { hashId, purposeTone } from "./purpose-tone";

const ids = Array.from(
  { length: 3000 },
  (_, i) =>
    `019b5f00-${(i * 7).toString(16).padStart(4, "0")}-7000-8000-000000000000`
);

describe("purposeTone", () => {
  // Written out: a change to the hash would repaint every Purpose.
  it("never changes for an id", () => {
    expect(purposeTone("purpose-x")).toBe(
      "oklch(var(--tone-2) var(--tone-chroma) 303)"
    );
    expect(purposeTone("purpose-y")).toBe(
      "oklch(var(--tone-0) var(--tone-chroma) 328)"
    );
  });

  it("is a hue at one of the theme's three lightnesses", () => {
    for (const id of ids) {
      const parts =
        /^oklch\(var\(--tone-([012])\) var\(--tone-chroma\) (\d+)\)$/.exec(
          purposeTone(id)
        );
      expect(parts).not.toBeNull();
      expect(Number(parts![2])).toBeLessThan(360);
    }
  });

  it("spreads ids that differ by a few characters over every hue and lightness", () => {
    const sixths = Array.from({ length: 6 }, () => 0);
    const tiers = [0, 0, 0];
    for (const id of ids) {
      const h = hashId(id);
      sixths[Math.floor((h % 360) / 60)]++;
      tiers[(h >>> 16) % 3]++;
    }
    for (const count of sixths) {
      expect(count).toBeGreaterThan(400);
      expect(count).toBeLessThan(600);
    }
    for (const count of tiers) {
      expect(count).toBeGreaterThan(880);
      expect(count).toBeLessThan(1120);
    }
  });
});
