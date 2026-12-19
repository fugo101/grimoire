import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig, { deploymentIdFor } from "../../next.config";

const { version } = JSON.parse(
  fs.readFileSync(
    path.resolve(import.meta.dirname, "../../package.json"),
    "utf8"
  )
) as { version: string };

describe("next.config version wiring", () => {
  it("has a real version to wire (control)", () => {
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it("derives the deploymentId from package.json's version", () => {
    expect(nextConfig.deploymentId).toBe(deploymentIdFor(version));
    expect(nextConfig.deploymentId).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("maps a version to the characters Next accepts", () => {
    expect(deploymentIdFor("2.7.1")).toBe("2-7-1");
    expect(deploymentIdFor("2.8.0-rc.1+build")).toBe("2-8-0-rc-1-build");
  });

  it("inlines it for the client bundle", () => {
    expect(nextConfig.env?.NEXT_PUBLIC_APP_VERSION).toBe(version);
  });

  it("sends it as X-App-Version on every path, beside the other headers", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const everything = rules.find((rule) => rule.source === "/:path*");
    expect(everything?.headers).toEqual(
      expect.arrayContaining([
        { key: "X-App-Version", value: version },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ])
    );
  });
});
