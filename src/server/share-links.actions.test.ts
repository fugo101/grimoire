import { beforeEach, describe, expect, it, vi } from "vitest";
import { getShareLinks } from "@/lib/db/queries";
import {
  createShareLink,
  rotateShareLinkCode,
  updateShareLink,
} from "@/server/share-links.actions";
import { PURPOSE, seedTwoDimensions } from "@/test/fixtures";
import { signIn, signOut } from "@/test/session";
import { withTempDatabase } from "@/test/temp-db";

vi.mock("next/headers", async () => {
  const { cookieJar } = await import("@/test/session");
  return { cookies: async () => cookieJar() };
});

withTempDatabase("share-link-actions-test", seedTwoDimensions);
beforeEach(signIn);

const purposeIds = [Object.values(PURPOSE)[0]];

/** The screen shows what comes back without reading the list again. */
describe("a write to a share link", () => {
  it("hands back the link as the list will have it", async () => {
    const created = await createShareLink({ name: "A", code: "", purposeIds });
    expect(created.link?.code).toMatch(/^[0-9a-z]{12}$/);
    expect(await getShareLinks()).toContainEqual(created.link);

    const { id, code } = created.link!;
    const rotated = await rotateShareLinkCode(id);
    expect(rotated.link).toMatchObject({ id, name: "A" });
    expect(rotated.link?.code).not.toBe(code);
    expect(await getShareLinks()).toContainEqual(rotated.link);

    const updated = await updateShareLink(id, {
      name: "B",
      code: "",
      purposeIds,
    });
    expect(updated.link).toEqual({ ...rotated.link, name: "B" });
  });

  it("hands back nothing without a session", async () => {
    signOut();
    const refused = await createShareLink({ name: "C", code: "", purposeIds });
    expect(refused.success).toBe(false);
    expect(refused.link).toBeUndefined();
  });
});
