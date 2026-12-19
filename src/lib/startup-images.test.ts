import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INSTALLED_APP_ICONS, ROOT_ICONS } from "./root-icons";
import { IPHONE_SCREENS, STARTUP_IMAGES } from "./startup-images";

const PUBLIC = path.resolve(import.meta.dirname, "../../public");

function pngSize(url: string): string | undefined {
  const file = path.join(PUBLIC, url);
  if (!fs.existsSync(file)) return;
  const png = fs.readFileSync(file);
  if (png.toString("ascii", 12, 16) !== "IHDR") return;
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

/** Read straight from the media query, so a wrong file name cannot hide. */
function expectedSize(media: string): string {
  const n = (feature: string) =>
    Number(new RegExp(`\\(${feature}: ([\\d.]+)`).exec(media)?.[1]);
  const ratio = n("-webkit-device-pixel-ratio");
  return `${n("device-width") * ratio}x${n("device-height") * ratio}`;
}

describe("iOS startup images", () => {
  it("has a light and a dark image for every screen, each its own file", () => {
    expect(STARTUP_IMAGES).toHaveLength(IPHONE_SCREENS.length * 2);
    expect(new Set(STARTUP_IMAGES.map((i) => i.url)).size).toBe(
      STARTUP_IMAGES.length
    );
    expect(new Set(STARTUP_IMAGES.map((i) => i.media)).size).toBe(
      STARTUP_IMAGES.length
    );
  });

  it.each(STARTUP_IMAGES)("$url is a PNG the size its media asks for", (i) => {
    expect(i.rel).toBe("apple-touch-startup-image");
    expect(pngSize(i.url)).toBe(expectedSize(i.media));
  });

  it("would catch a file of the wrong size (control)", () => {
    const [light] = STARTUP_IMAGES;
    const other = STARTUP_IMAGES.find(
      (i) => pngSize(i.url) !== pngSize(light.url)
    );
    expect(other).toBeDefined();
    expect(pngSize(other!.url)).not.toBe(expectedSize(light.media));
  });

  it("puts light first unconditioned and dark after it, conditioned", () => {
    const half = IPHONE_SCREENS.length;
    expect(
      STARTUP_IMAGES.slice(0, half).every(
        (i) => i.url.endsWith("-light.png") && !i.media.includes("prefers")
      )
    ).toBe(true);
    expect(
      STARTUP_IMAGES.slice(half).every(
        (i) =>
          i.url.endsWith("-dark.png") &&
          i.media.endsWith("(prefers-color-scheme: dark)")
      )
    ).toBe(true);
  });
});

/*
 * Read as source: importing the layout or the login page here would pull
 * their client components into the server test project.
 */
describe("where the splash links go", () => {
  const APP = path.resolve(import.meta.dirname, "../app");
  const source = (file: string) =>
    fs.readFileSync(path.join(APP, file), "utf8");

  it("is every page that links the manifest, and only those", () => {
    const tsx = fs
      .readdirSync(APP, { recursive: true })
      .map(String)
      .filter((f) => f.endsWith(".tsx"));
    const linkingManifest = tsx.filter((f) =>
      source(f).includes('manifest: "/manifest.webmanifest"')
    );
    expect(linkingManifest.sort()).toEqual([
      "dashboard/layout.tsx",
      "login/page.tsx",
    ]);
    for (const f of tsx) {
      expect(source(f).includes("icons: INSTALLED_APP_ICONS"), f).toBe(
        linkingManifest.includes(f)
      );
    }
  });

  it("keeps the root icons, since Next replaces a parent's icons", () => {
    expect(INSTALLED_APP_ICONS).toMatchObject(ROOT_ICONS);
  });
});
