import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { THEME_BACKGROUND, themeChrome } from "./theme";

describe("THEME_BACKGROUND", () => {
  // The browser chrome and the splash screens take the colour from theme.ts,
  // the page takes it from app.css; nothing but this ties the two together.
  it("is the --background each theme paints", () => {
    const css = fs.readFileSync(
      path.resolve(import.meta.dirname, "../styles/app.css"),
      "utf8"
    );
    const background = (selector: string) =>
      new RegExp(
        `^\\s*${selector} \\{[^}]*?--background: (#[0-9a-f]{6});`,
        "m"
      ).exec(css)?.[1];
    expect(background(":root")).toBe(THEME_BACKGROUND.light);
    expect(background("\\.dark")).toBe(THEME_BACKGROUND.dark);
  });
});

describe("themeChrome", () => {
  it("uses the light background for both OS schemes when light is selected", () => {
    expect(themeChrome("light")).toEqual({
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#f2f1ee" },
        { media: "(prefers-color-scheme: dark)", color: "#f2f1ee" },
      ],
      colorScheme: "light",
    });
  });

  it("uses the dark background for both OS schemes when dark is selected", () => {
    expect(themeChrome("dark")).toEqual({
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#141617" },
        { media: "(prefers-color-scheme: dark)", color: "#141617" },
      ],
      colorScheme: "dark",
    });
  });

  it("matches each OS scheme when system is selected", () => {
    expect(themeChrome("system")).toEqual({
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#f2f1ee" },
        { media: "(prefers-color-scheme: dark)", color: "#141617" },
      ],
      colorScheme: "light dark",
    });
  });
});
