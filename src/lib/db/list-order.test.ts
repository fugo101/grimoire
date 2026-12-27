import { expect, it } from "vitest";
import { db } from "@/lib/db";
import { getFundingSources, getPurposes } from "@/lib/db/queries";
import { fundingSources, purposes } from "@/lib/db/schema";
import { withTempDatabase } from "@/test/temp-db";

const NAMES = ["Zeta", "Đa", "Ăm", "Bo"];
const rows = NAMES.map((name, i) => ({
  id: `id-${i}`,
  name,
  createdAt: `2026-01-0${i + 1} 08:00:00`,
}));

withTempDatabase("list-order-test", async () => {
  await db.insert(purposes).values(rows);
  await db.insert(fundingSources).values(rows);
});

it("lists both dimensions in Vietnamese order, not byte order", async () => {
  const sorted = ["Ăm", "Bo", "Đa", "Zeta"];
  expect((await getPurposes()).map((p) => p.name)).toEqual(sorted);
  expect((await getFundingSources()).map((s) => s.name)).toEqual(sorted);
});

it("ships each Purpose with its mark, by creation and not by that order", async () => {
  expect((await getPurposes()).map((p) => [p.name, p.mark])).toEqual([
    ["Ăm", 2],
    ["Bo", 3],
    ["Đa", 1],
    ["Zeta", 0],
  ]);
});
