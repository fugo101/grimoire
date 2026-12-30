import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mcp/route";
import { db } from "@/lib/db";
import {
  fundingSources,
  purposes,
  shareLinkPurposes,
  shareLinks,
  transactions,
} from "@/lib/db/schema";
import { FUNDING, PURPOSE, TXN, seedTwoDimensions } from "@/test/fixtures";
import { call, mcpRequest, read, rpc, withAccess } from "@/test/mcp";
import { withTempDatabase } from "@/test/temp-db";

vi.mock("next-intl/server", async () => {
  const { catalogTranslations } = await import("@/test/mcp");
  return { getTranslations: catalogTranslations };
});

withAccess();
withTempDatabase("mcp-changes-test", seedTwoDimensions);

type Op = Record<string, unknown>;

const preview = (...ops: Op[]) => read("preview_changes", { ops });
const apply = (ops: Op[], more: object = {}) =>
  read("apply_changes", { ops, ...more });

/** What a tool refused with. */
async function refused(tool: string, args: object) {
  const result = await call(tool, args);
  expect(result.isError, result.content[0].text).toBe(true);
  return JSON.parse(result.content[0].text).error;
}

const everything = () => ({
  purposes: db.select().from(purposes).all(),
  fundingSources: db.select().from(fundingSources).all(),
  scope: db.select().from(shareLinkPurposes).all(),
  transactions: db.select().from(transactions).all(),
});

const transaction = (id: string) =>
  everything().transactions.find((row) => row.id === id);

const move = (row: { id: string; purposeId: string }, to: string): Op => ({
  op: "update_transaction",
  id: row.id,
  changes: { purposeId: { from: row.purposeId, to } },
});

const remove = ({ id, ...row }: (typeof TXN)[keyof typeof TXN]): Op => ({
  op: "delete_transaction",
  id,
  expect: { ...row, note: "" },
});

const snapshotDirectory = () =>
  path.join(path.dirname(process.env.DATABASE_URL!), "snapshots");
const snapshots = () =>
  fs.existsSync(snapshotDirectory())
    ? fs.readdirSync(snapshotDirectory()).sort()
    : [];

const newPurposes = (count: number): Op[] =>
  Array.from({ length: count }, (_, i) => ({
    op: "create_purpose",
    ref: `new:${i}`,
    name: `Mục ${i}`,
  }));

/** Every operation there is, with a Purpose split off and used at once. */
const EVERY_OP: Op[] = [
  { op: "create_purpose", ref: "new:split", name: "  Mục mới " },
  { op: "create_funding_source", ref: "new:pot", name: "Nguồn mới" },
  {
    op: "create_transaction",
    ref: "new:txn",
    date: "2026-04-01T08:30",
    amount: 12000,
    note: "ghi chú",
    purposeId: "new:split",
    fundingSourceId: "new:pot",
  },
  move(TXN.febXA, "new:split"),
  {
    op: "update_transaction",
    id: TXN.febXB.id,
    changes: {
      amount: { from: 33000, to: 3300 },
      date: { from: TXN.febXB.date, to: "2026-02-12T10:15" },
      note: { from: "", to: "sửa" },
      fundingSourceId: { from: FUNDING.b, to: FUNDING.a },
    },
  },
  remove(TXN.febZA),
  { op: "delete_purpose", id: PURPOSE.z, name: "Mục Z" },
  { op: "delete_funding_source", id: FUNDING.b, name: "Nguồn B" },
  {
    op: "rename_purpose",
    id: PURPOSE.x,
    name: { from: "Mục X", to: "Mục XX" },
  },
  {
    op: "rename_funding_source",
    id: FUNDING.a,
    name: { from: "Nguồn A", to: "Nguồn AA" },
  },
];

describe("the two write tools", () => {
  it("asks for a human before writing, and only then", async () => {
    const response = await POST(await mcpRequest("tools/list"));
    const { tools } = (await rpc(response)).result;
    const tool = (name: string) =>
      tools.find((entry: { name: string }) => entry.name === name);

    expect(tool("apply_changes")).toMatchObject({
      _meta: { "anthropic/requiresUserInteraction": true },
      annotations: { readOnlyHint: false, destructiveHint: true },
    });
    expect(tool("preview_changes")).toMatchObject({
      annotations: { readOnlyHint: true },
    });
  });
});

describe("apply_changes", () => {
  it("carries out every kind of operation, in order", async () => {
    const { created } = await apply(EVERY_OP);

    const after = everything();
    expect(after.purposes.map(({ id, name }) => [id, name]).sort()).toEqual(
      [
        [PURPOSE.x, "Mục XX"],
        [PURPOSE.y, "Mục Y"],
        [created["new:split"], "Mục mới"],
      ].sort()
    );
    expect(after.fundingSources.map(({ name }) => name).sort()).toEqual([
      "Nguồn AA",
      "Nguồn mới",
    ]);
    expect(transaction(created["new:txn"])).toMatchObject({
      date: "2026-04-01T08:30",
      amount: 12000,
      note: "ghi chú",
      purposeId: created["new:split"],
      fundingSourceId: created["new:pot"],
    });
    expect(transaction(TXN.febXA.id)).toMatchObject({
      ...TXN.febXA,
      purposeId: created["new:split"],
    });
    expect(transaction(TXN.febXB.id)).toMatchObject({
      amount: 3300,
      date: "2026-02-12T10:15",
      note: "sửa",
      purposeId: PURPOSE.x,
      fundingSourceId: FUNDING.a,
    });
    expect(transaction(TXN.febZA.id)).toBeUndefined();
    // The control: what no operation named is as it was.
    expect(transaction(TXN.janXA.id)).toMatchObject(TXN.janXA);
  });

  it("makes its own ids rather than taking the caller's", async () => {
    const { created } = await apply([
      { op: "create_purpose", ref: "new:a", name: "Mục A" },
    ]);

    expect(created["new:a"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("merges two Purposes in one batch", async () => {
    await apply([
      move(TXN.febYA, PURPOSE.x),
      { op: "delete_purpose", id: PURPOSE.y, name: "Mục Y" },
    ]);

    expect(transaction(TXN.febYA.id)?.purposeId).toBe(PURPOSE.x);
    expect(everything().purposes).toHaveLength(2);
  });
});

describe("preview_changes", () => {
  it("takes as many as 500 operations", async () => {
    expect((await preview(...newPurposes(500))).ops).toBe(500);
  });

  it("changes nothing, and keeps no snapshot", async () => {
    const before = everything();

    const result = await preview(...EVERY_OP);

    expect(result.ops).toBe(EVERY_OP.length);
    expect(everything()).toEqual(before);
    expect(snapshots()).toEqual([]);
    // The control: the same batch does change things when applied.
    await apply(EVERY_OP);
    expect(everything()).not.toEqual(before);
  });
});

describe.each(["preview_changes", "apply_changes"])("%s refuses", (tool) => {
  const good: Op = {
    op: "rename_purpose",
    id: PURPOSE.x,
    name: { from: "Mục X", to: "Mục XX" },
  };

  it.each<[string, Op, string]>([
    [
      "an amount that has changed since",
      {
        op: "update_transaction",
        id: TXN.janXA.id,
        changes: { amount: { from: 1, to: 2 } },
      },
      "errors.changes.stale",
    ],
    [
      "a Transaction to delete that has changed since",
      {
        ...remove(TXN.janXA),
        expect: { ...TXN.febXA, id: undefined, note: "" },
      },
      "errors.changes.stale",
    ],
    [
      "a name that has changed since",
      { op: "delete_purpose", id: PURPOSE.z, name: "Tên cũ" },
      "errors.changes.stale",
    ],
    [
      "a Transaction that is not there",
      {
        op: "update_transaction",
        id: "gone",
        changes: { amount: { from: 1, to: 2 } },
      },
      "errors.transactions.notFound",
    ],
    [
      "a Purpose that is not there",
      { op: "delete_purpose", id: "gone", name: "x" },
      "dimensions.purpose.errors.notFound",
    ],
    [
      "a Funding Source's id where a Purpose's belongs",
      move(TXN.janXA, FUNDING.a),
      "dimensions.purpose.errors.notFound",
    ],
    [
      "a ref nothing earlier created",
      move(TXN.janXA, "new:nothing"),
      "errors.changes.unknownRef",
    ],
    [
      "a Purpose still in use",
      { op: "delete_purpose", id: PURPOSE.z, name: "Mục Z" },
      "dimensions.purpose.errors.inUse",
    ],
    [
      "a name that is taken",
      { op: "create_purpose", ref: "new:a", name: "Mục Y" },
      "dimensions.purpose.errors.nameTaken",
    ],
    [
      "an empty name",
      { op: "create_funding_source", ref: "new:a", name: "  " },
      "dimensions.fundingSource.nameRequired",
    ],
    [
      "an amount of nothing",
      {
        op: "update_transaction",
        id: TXN.janXA.id,
        changes: { amount: { from: 11000, to: 0 } },
      },
      "validation.amountPositive",
    ],
  ])("%s, and the whole batch with it", async (_name, op, key) => {
    const before = everything();

    const error = await refused(tool, { ops: [good, op] });

    expect(error).toMatchObject({ op: 1, key });
    expect(error.message).toMatch(/\p{L}+ \p{L}+/u);
    expect(everything()).toEqual(before);
    expect(snapshots()).toEqual([]);
  });

  const row = { ...TXN.febXB, note: "" };
  const { id: rowId, ...values } = row;
  const elsewhere = {
    date: "2026-02-12T09:01",
    amount: 33001,
    note: "khác",
    purposeId: PURPOSE.y,
    fundingSourceId: FUNDING.a,
  };

  it.each(Object.keys(values) as (keyof typeof values)[])(
    "a Transaction whose %s alone is not what was expected",
    async (field) => {
      const stale = { key: "errors.changes.stale", op: 0, field };
      const update = (from: unknown): Op => ({
        op: "update_transaction",
        id: rowId,
        changes: { [field]: { from, to: values[field] } },
      });
      const deletion = (expected: object): Op => ({
        op: "delete_transaction",
        id: rowId,
        expect: expected,
      });

      expect(
        await refused(tool, { ops: [update(elsewhere[field])] })
      ).toMatchObject(stale);
      expect(
        await refused(tool, {
          ops: [deletion({ ...values, [field]: elsewhere[field] })],
        })
      ).toMatchObject(stale);
      // The control: the same two with the right value are accepted.
      await preview(update(values[field]), deletion(values));
    }
  );

  it.each([
    ["purpose", PURPOSE.x, "Mục X"],
    ["funding_source", FUNDING.a, "Nguồn A"],
  ])(
    "a rename of a %s from a name it no longer has",
    async (kind, id, name) => {
      const renameFrom = (from: string): Op => ({
        op: `rename_${kind}`,
        id,
        name: { from, to: "Tên mới" },
      });

      expect(
        await refused(tool, { ops: [renameFrom("Tên cũ")] })
      ).toMatchObject({ key: "errors.changes.stale", field: "name" });
      await preview(renameFrom(name));
    }
  );

  it("says what a stale value is now", async () => {
    const error = await refused(tool, {
      ops: [
        {
          op: "update_transaction",
          id: TXN.janXA.id,
          changes: { amount: { from: 1, to: 2 } },
        },
      ],
    });

    expect(error).toMatchObject({
      op: 0,
      field: "amount",
      expected: 1,
      current: 11000,
    });
  });

  it("a ref of the wrong kind, or used twice", async () => {
    const pot = { op: "create_funding_source", ref: "new:a", name: "Nguồn C" };

    expect(
      await refused(tool, { ops: [pot, move(TXN.janXA, "new:a")] })
    ).toMatchObject({ op: 1, key: "errors.changes.unknownRef" });
    expect(
      await refused(tool, {
        ops: [pot, { op: "create_purpose", ref: "new:a", name: "Mục C" }],
      })
    ).toMatchObject({ op: 1, key: "errors.changes.duplicateRef" });
  });

  it.each([
    ["no operations", []],
    ["more than 500", newPurposes(501)],
    ["an operation the app does not have", [{ op: "merge_purposes" }]],
    ["a change to a Share Link", [{ op: "delete_share_link", id: "link-1" }]],
    ["a parameter it does not know", [{ ...good, force: true }]],
    [
      "an update of nothing",
      [{ op: "update_transaction", id: TXN.janXA.id, changes: {} }],
    ],
    ...[0.4, 5500.5, 1e300].map((to): [string, Op[]] => [
      `${to} as an amount`,
      [
        {
          op: "update_transaction",
          id: TXN.janXA.id,
          changes: { amount: { from: 11000, to } },
        },
      ],
    ]),
    ...[
      "2026-04-01",
      "2026-02-30T09:00",
      "2026-04-01T09:00Z",
      "2026-04-01T09:00:00",
    ].map((to): [string, Op[]] => [
      `${to} as a date`,
      [
        {
          op: "update_transaction",
          id: TXN.janXA.id,
          changes: { date: { from: TXN.janXA.date, to } },
        },
      ],
    ]),
  ])("%s", async (_name, ops) => {
    const before = everything();

    expect((await call(tool, { ops })).isError).toBe(true);
    expect(everything()).toEqual(before);
  });
});

describe("what becomes visible through a Share Link", () => {
  beforeEach(() => {
    db.insert(shareLinks)
      .values({ id: "link-off", code: "off-code", name: "Off", enabled: false })
      .run();
    db.insert(shareLinkPurposes)
      .values({ shareLinkId: "link-off", purposeId: PURPOSE.z })
      .run();
  });

  const shareZ = move(TXN.febZA, PURPOSE.y);
  const hideJanuary = move(TXN.janXA, PURPOSE.z);

  it("is reported by operation, both ways", async () => {
    const rename = {
      op: "rename_purpose",
      id: PURPOSE.x,
      name: { from: "Mục X", to: "Mục XX" },
    };

    // "link-off" covers Mục Z, but a disabled link shares nothing.
    expect((await preview(rename, shareZ, hideJanuary)).shareLinks).toEqual([
      {
        id: "link-1",
        name: "Test link",
        enabled: true,
        startsSharing: [1],
        stopsSharing: [2],
        losesPurposes: [],
      },
    ]);
  });

  it("is nothing for a batch that moves nothing across a link", async () => {
    expect((await preview(move(TXN.janXA, PURPOSE.y))).shareLinks).toEqual([]);
  });

  it("needs an acknowledgement to go up", async () => {
    const before = everything();

    expect((await preview(shareZ)).needsAcknowledgement).toBe(true);
    const error = await refused("apply_changes", { ops: [shareZ] });
    expect(error.key).toBe("errors.changes.newExposure");
    expect(error.shareLinks[0]).toMatchObject({
      id: "link-1",
      startsSharing: [0],
    });
    expect(everything()).toEqual(before);
    expect(snapshots()).toEqual([]);

    await apply([shareZ], {
      acknowledgeNewExposure: [{ id: "link-1", startsSharing: [0] }],
    });
    expect(transaction(TXN.febZA.id)?.purposeId).toBe(PURPOSE.y);
  });

  it("needs one for each link and each Transaction, not for the batch", async () => {
    const newZ = move(TXN.janXA, PURPOSE.z);
    const agreed = [{ id: "link-1", startsSharing: [0] }];
    const ops = [shareZ, newZ];
    expect((await preview(...ops)).shareLinks).toHaveLength(1);

    // Between the preview and the apply, the admin turns the other link on.
    const enable = (enabled: boolean) =>
      db
        .update(shareLinks)
        .set({ enabled })
        .where(eq(shareLinks.id, "link-off"))
        .run();
    enable(true);
    const error = await refused("apply_changes", {
      ops,
      acknowledgeNewExposure: agreed,
    });
    expect(error.key).toBe("errors.changes.newExposure");
    expect(error.shareLinks).toHaveLength(2);
    expect(
      await refused("apply_changes", {
        ops: [newZ, shareZ],
        acknowledgeNewExposure: [
          ...agreed,
          { id: "link-off", startsSharing: [0] },
        ],
      })
    ).toMatchObject({ key: "errors.changes.newExposure" });

    // The control: what was agreed to goes through.
    enable(false);
    await apply(ops, { acknowledgeNewExposure: agreed });
    expect(transaction(TXN.febZA.id)?.purposeId).toBe(PURPOSE.y);
  });

  it("is not agreed to for one link by agreeing for another", async () => {
    db.insert(shareLinks).values({ id: "link-2", code: "second-code" }).run();
    db.insert(shareLinkPurposes)
      .values({ shareLinkId: "link-2", purposeId: PURPOSE.y })
      .run();
    const first = { id: "link-1", startsSharing: [0] };
    const second = { id: "link-2", startsSharing: [0] };

    expect(
      await refused("apply_changes", {
        ops: [shareZ],
        acknowledgeNewExposure: [first],
      })
    ).toMatchObject({ key: "errors.changes.newExposure" });
    await apply([shareZ], { acknowledgeNewExposure: [first, second] });
  });

  it("needs none to go down", async () => {
    expect((await preview(hideJanuary)).needsAcknowledgement).toBe(false);
    await apply([hideJanuary]);
    expect(transaction(TXN.janXA.id)?.purposeId).toBe(PURPOSE.z);
  });

  it("counts a new Transaction in a shared Purpose", async () => {
    const result = await preview({
      op: "create_transaction",
      ref: "new:txn",
      date: "2026-04-01T08:30",
      amount: 12000,
      note: "",
      purposeId: PURPOSE.x,
      fundingSourceId: FUNDING.a,
    });

    expect(result.shareLinks[0].startsSharing).toEqual([0]);
    expect(result.needsAcknowledgement).toBe(true);
  });

  it("counts a Transaction one link shows already and another starts to", async () => {
    db.update(shareLinks)
      .set({ enabled: true })
      .where(eq(shareLinks.id, "link-off"))
      .run();

    const { shareLinks: links } = await preview(hideJanuary);

    expect(links).toEqual([
      expect.objectContaining({ id: "link-1", stopsSharing: [0] }),
      expect.objectContaining({ id: "link-off", startsSharing: [0] }),
    ]);
  });

  it("reports the Purposes a link loses", async () => {
    const result = await preview(move(TXN.febYA, PURPOSE.x), {
      op: "delete_purpose",
      id: PURPOSE.y,
      name: "Mục Y",
    });

    expect(result.shareLinks).toEqual([
      expect.objectContaining({
        id: "link-1",
        startsSharing: [],
        stopsSharing: [],
        losesPurposes: [{ id: PURPOSE.y, name: "Mục Y" }],
      }),
    ]);
  });

  it.each(["preview_changes", "apply_changes"])(
    "may not run out: %s refuses to take a link's last Purpose",
    async (tool) => {
      const error = await refused(tool, {
        ops: [
          move(TXN.febZA, PURPOSE.y),
          { op: "delete_purpose", id: PURPOSE.z, name: "Mục Z" },
        ],
      });

      expect(error.key).toBe("errors.changes.emptiesShareLink");
      expect(error.shareLinks).toEqual([
        expect.objectContaining({ id: "link-off" }),
      ]);
    }
  );

  it("lets a link that was empty before stand in nobody's way", async () => {
    db.insert(shareLinks)
      .values({ id: "link-empty", code: "empty-code", name: null })
      .run();

    await apply([hideJanuary]);

    expect(transaction(TXN.janXA.id)?.purposeId).toBe(PURPOSE.z);
  });
});

describe("the snapshot before each apply", () => {
  const nudge = (from: number, to: number): Op => ({
    op: "update_transaction",
    id: TXN.janXA.id,
    changes: { amount: { from, to } },
  });

  it("holds the data as it was, whole and readable", async () => {
    const { snapshot } = await apply([nudge(11000, 5)]);

    expect(snapshots()).toEqual([snapshot]);
    const copy = new Database(path.join(snapshotDirectory(), snapshot), {
      readonly: true,
    });
    try {
      expect(copy.pragma("integrity_check", { simple: true })).toBe("ok");
      expect(
        copy
          .prepare("select amount from transactions where id = ?")
          .pluck()
          .get(TXN.janXA.id)
      ).toBe(11000);
    } finally {
      copy.close();
    }
    expect(transaction(TXN.janXA.id)?.amount).toBe(5);
  });

  it("is kept for the last ten, and nothing else is removed", async () => {
    fs.mkdirSync(snapshotDirectory());
    fs.writeFileSync(path.join(snapshotDirectory(), "mine.db"), "");
    const made: string[] = [];
    for (let i = 0; i < 12; i++) {
      made.push((await apply([nudge(i || 11000, i + 1)])).snapshot);
    }

    expect(snapshots()).toEqual([...made.slice(-10), "mine.db"].sort());
  });

  it("is never the one removed, even when the clock was ahead before", async () => {
    fs.mkdirSync(snapshotDirectory());
    for (let day = 10; day < 20; day++) {
      const name = `2099-01-${day}T00-00-00-000Z-abcd.db`;
      fs.writeFileSync(path.join(snapshotDirectory(), name), "");
    }

    const { snapshot } = await apply([nudge(11000, 5)]);

    expect(snapshots()).toHaveLength(10);
    expect(snapshots()).toContain(snapshot);
  });

  it("clears away a copy that was cut off", async () => {
    fs.mkdirSync(snapshotDirectory());
    fs.writeFileSync(
      path.join(
        snapshotDirectory(),
        "2026-01-01T00-00-00-000Z-abcd.db.partial"
      ),
      ""
    );

    const { snapshot } = await apply([nudge(11000, 5)]);

    expect(snapshots()).toEqual([snapshot]);
  });

  it("is required: without it nothing is written", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // A file where the directory should be.
    fs.writeFileSync(snapshotDirectory(), "");

    const result = await call("apply_changes", { ops: [nudge(11000, 5)] });

    expect(result.isError).toBe(true);
    expect(transaction(TXN.janXA.id)?.amount).toBe(11000);
    vi.restoreAllMocks();
  });
});
