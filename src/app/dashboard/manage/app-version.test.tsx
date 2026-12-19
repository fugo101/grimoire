import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { withIntl } from "@/test/intl";
import { AppVersion } from "./app-version";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/manage" }));

afterEach(() => vi.unstubAllEnvs());

describe("AppVersion", () => {
  it("reads 'Grimoire v<version>' from the catalog", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "2.7.1");
    expect(renderToStaticMarkup(withIntl(<AppVersion />))).toContain(
      "Grimoire v2.7.1"
    );
  });

  it("renders nothing without a built-in version", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "");
    expect(renderToStaticMarkup(withIntl(<AppVersion />))).toBe("");
  });
});

describe("where the version shows", () => {
  it("is rendered by the Manage layout", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "2.7.1");
    const { default: ManageLayout } =
      await import("@/app/dashboard/manage/layout");
    const html = renderToStaticMarkup(
      withIntl(<ManageLayout>{null}</ManageLayout>)
    );
    expect(html).toContain("Grimoire v2.7.1");
  });

  it("is not used by /p/[code] or /login (control: the Manage layout is)", () => {
    const app = path.resolve(import.meta.dirname, "../..");
    const uses = (dir: string) =>
      fs
        .readdirSync(path.join(app, dir), { recursive: true })
        .filter((f) => String(f).endsWith(".tsx"))
        .some((f) =>
          fs
            .readFileSync(path.join(app, dir, String(f)), "utf8")
            .includes("app-version")
        );
    expect(uses("dashboard/manage")).toBe(true);
    expect(uses("p")).toBe(false);
    expect(uses("login")).toBe(false);
  });
});
