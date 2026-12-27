import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MARK_COUNT, markDrawing, markTone, withMarks } from "./purpose-marks";

const made = (id: string, createdAt: string, name = id) => ({
  id,
  createdAt,
  name,
});
const marks = (list: { id: string; mark: number }[]) =>
  Object.fromEntries(list.map((p) => [p.id, p.mark]));

describe("withMarks", () => {
  const a = made("a", "2026-01-01 08:00:00");
  const b = made("b", "2026-01-02 08:00:00");
  const c = made("c", "2026-01-03 08:00:00");

  it("numbers by creation, whatever order the list is in", () => {
    const listed = withMarks([c, a, b]);
    expect(listed.map((p) => p.id)).toEqual(["c", "a", "b"]);
    expect(marks(listed)).toEqual({ a: 0, b: 1, c: 2 });
  });

  it("keeps every mark when one is renamed or a new one is added", () => {
    const before = marks(withMarks([a, b, c]));
    const later = made("0-sorts-first", "2026-02-01 08:00:00");
    const after = marks(withMarks([later, { ...a, name: "zzz" }, b, c]));
    expect(after).toMatchObject(before);
    expect(after[later.id]).toBe(3);
  });

  it("gives two made in the same second different marks", () => {
    const twins = withMarks([made("y", a.createdAt), made("x", a.createdAt)]);
    expect(marks(twins)).toEqual({ x: 0, y: 1 });
  });
});

describe("drawings and colours", () => {
  it("never repeats a drawing in the same colour in the first rounds", () => {
    const looks = Array.from(
      { length: MARK_COUNT * 4 },
      (_, mark) => `${markDrawing(mark)} ${markTone(mark)}`
    );
    expect(new Set(looks).size).toBe(looks.length);
  });

  it("has a colour in both themes for every mark", () => {
    const css = fs.readFileSync(
      path.resolve(import.meta.dirname, "../styles/app.css"),
      "utf8"
    );
    for (let i = 0; i < MARK_COUNT; i++)
      expect(css.match(new RegExp(`--p${i}: #`, "g")), `--p${i}`).toHaveLength(
        2
      );
    expect(css).not.toContain(`--p${MARK_COUNT}:`);
  });
});
