import { describe, expect, it } from "vitest";
import { themeChrome } from "./theme";

describe("themeChrome", () => {
  it("uses the light background for both OS schemes when light is selected", () => {
    expect(themeChrome("light")).toEqual({
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#fcfaf7" },
        { media: "(prefers-color-scheme: dark)", color: "#fcfaf7" },
      ],
      colorScheme: "light",
    });
  });

  it("uses the dark background for both OS schemes when dark is selected", () => {
    expect(themeChrome("dark")).toEqual({
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#0d0c0a" },
        { media: "(prefers-color-scheme: dark)", color: "#0d0c0a" },
      ],
      colorScheme: "dark",
    });
  });

  it("matches each OS scheme when system is selected", () => {
    expect(themeChrome("system")).toEqual({
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#fcfaf7" },
        { media: "(prefers-color-scheme: dark)", color: "#0d0c0a" },
      ],
      colorScheme: "light dark",
    });
  });
});
