import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT_ICONS } from "./root-icons";
import { THEME_BACKGROUND } from "./theme";

const PUBLIC = path.resolve(import.meta.dirname, "../../public");
const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");

type IconTarget = { src: string; sizes: string };
type ManifestIcon = IconTarget & { type: string; purpose: string };

function readManifest() {
  return JSON.parse(
    fs.readFileSync(path.join(PUBLIC, "manifest.webmanifest"), "utf8")
  ) as { icons: ManifestIcon[] };
}

function pngSize(src: string): string | undefined {
  if (!src.startsWith("/")) return;
  const filename = path.resolve(PUBLIC, `.${src}`);
  if (!filename.startsWith(PUBLIC + path.sep) || !fs.existsSync(filename))
    return;

  const target = fs.realpathSync(filename);
  if (!target.startsWith(PUBLIC + path.sep) || !fs.statSync(target).isFile())
    return;

  const png = fs.readFileSync(target);
  if (
    png.length < 24 ||
    !png.subarray(0, 8).equals(PNG_SIGNATURE) ||
    png.readUInt32BE(8) !== 13 ||
    png.toString("ascii", 12, 16) !== "IHDR"
  )
    return;

  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

function invalidIconTargets(icons: IconTarget[]): IconTarget[] {
  return icons.filter(({ src, sizes }) => pngSize(src) !== sizes);
}

describe("web app manifest", () => {
  it("installs Grimoire at the dashboard with login in scope", () => {
    expect(readManifest()).toMatchObject({
      name: "Grimoire",
      short_name: "Grimoire",
      lang: "vi",
      dir: "ltr",
      id: "/dashboard",
      start_url: "/dashboard",
      scope: "/",
      display: "standalone",
      theme_color: THEME_BACKGROUND.light,
      background_color: THEME_BACKGROUND.light,
    });
  });

  it("resolves every declared icon and the Apple touch icon to a PNG of the declared size", () => {
    const { icons } = readManifest();
    expect(
      icons.map(({ sizes, type, purpose }) => ({ sizes, type, purpose }))
    ).toEqual([
      { sizes: "192x192", type: "image/png", purpose: "any" },
      { sizes: "512x512", type: "image/png", purpose: "any" },
      { sizes: "512x512", type: "image/png", purpose: "maskable" },
    ]);
    expect(
      invalidIconTargets([
        ...icons,
        { src: ROOT_ICONS.apple, sizes: "180x180" },
      ])
    ).toEqual([]);
  });

  it("reports missing files and mismatched dimensions", () => {
    const missing = { src: "/icons/missing.png", sizes: "192x192" };
    const wrongSize = { src: ROOT_ICONS.apple, sizes: "192x192" };
    const correct = { src: ROOT_ICONS.apple, sizes: "180x180" };

    expect(invalidIconTargets([missing, wrongSize, correct])).toEqual([
      missing,
      wrongSize,
    ]);
  });
});
