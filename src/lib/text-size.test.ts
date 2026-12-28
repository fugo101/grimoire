import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { TEXT_SIZE_INIT_SCRIPT } from "./text-size";

/** Runs the script as <head> does, with nothing of this module in reach. */
function rootSize(body: number, { touch = true, before = "" } = {}) {
  const style = { fontSize: before };
  const probe = { style: { font: "" }, remove: () => {} };
  vm.runInNewContext(TEXT_SIZE_INIT_SCRIPT, {
    CSS: {
      supports: (property: string) =>
        property === "-webkit-touch-callout" ? touch : true,
    },
    document: {
      documentElement: { style, appendChild: () => {} },
      createElement: () => probe,
    },
    getComputedStyle: () => ({ fontSize: `${body}px` }),
  });
  return style.fontSize;
}

describe("TEXT_SIZE_INIT_SCRIPT", () => {
  it("leaves the page alone at an iPhone's default size", () => {
    expect(rootSize(17)).toBe("");
  });

  it("follows larger and smaller text", () => {
    expect(rootSize(23)).toBe("21.65px");
    expect(rootSize(14)).toBe("13.18px");
  });

  it("stops at twice the size", () => {
    expect(rootSize(33)).toBe("31.06px");
    expect(rootSize(53)).toBe("32px");
  });

  it("goes back once the phone does", () => {
    expect(rootSize(17, { before: "21.65px" })).toBe("");
  });

  it("does not touch a Mac, whose Safari always answers 13px", () => {
    expect(rootSize(13, { touch: false })).toBe("");
  });

  it("does nothing with an answer that is no size", () => {
    expect(rootSize(NaN)).toBe("");
  });
});

describe("app.css", () => {
  // Chrome gives up following the phone's text size on a page that sets one.
  it("sets no font size on <html>", () => {
    const css = fs
      .readFileSync(path.resolve(import.meta.dirname, "../styles/app.css"))
      .toString()
      .replace(/\/\*[^]*?\*\//g, "");
    const blocks = [...css.matchAll(/^\s*(?:html|:root) \{([^}]*)\}/gm)];
    expect(blocks.length).toBeGreaterThan(2);
    for (const [, body] of blocks) {
      expect(body).not.toMatch(/^\s*font(-size)?:|@apply [^;]*\btext-/m);
    }
  });
});
