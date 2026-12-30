import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { POST } from "@/app/api/mcp/route";
import { closeDatabase, db } from "@/lib/db";
import { purposes, transactions } from "@/lib/db/schema";
import { getOverview } from "@/server/overview.queries";
import {
  FUNDING,
  PURPOSE,
  SHARE_CODE,
  TXN,
  seedTwoDimensions,
} from "@/test/fixtures";
import { mcpRequest, rpc, withAccess } from "@/test/mcp";
import { withTempDatabase } from "@/test/temp-db";
import messages from "../../messages/vi.json";

// next-intl finds the app's catalog through its build plugin, which vitest
// does not run. This reads the same one; no message here interpolates.
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) =>
    key
      .split(".")
      .reduce(
        (node: unknown, part) => (node as Record<string, unknown>)[part],
        messages
      ),
}));

withAccess();
withTempDatabase("mcp-tools-test", seedTwoDimensions);

type ToolResult = { content: { text: string }[]; isError?: boolean };

async function call(name: string, args: object = {}): Promise<ToolResult> {
  const response = await POST(
    await mcpRequest("tools/call", { name, arguments: args })
  );
  const message = await rpc(response);
  if (!message.result) throw new Error(JSON.stringify(message));
  return message.result;
}

/** The data a tool answered with; a refusal fails the test. */
async function read(name: string, args: object = {}) {
  const result = await call(name, args);
  if (result.isError) throw new Error(result.content[0].text);
  return JSON.parse(result.content[0].text);
}

const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

const NEWEST_FIRST = [
  TXN.marXA.id,
  TXN.febZA.id,
  TXN.febYA.id,
  TXN.febXB.id,
  TXN.febXA.id,
  TXN.janXA.id,
];

describe("the tool list", () => {
  it("promises no news of changes, so no stream is held open for any", async () => {
    const response = await POST(
      await mcpRequest("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "test", version: "0" },
      })
    );

    expect((await rpc(response)).result.capabilities.tools).toEqual({
      listChanged: false,
    });
  });

  it("offers reading and nothing else", async () => {
    const response = await POST(await mcpRequest("tools/list"));
    const { tools } = (await rpc(response)).result;

    expect(tools.map((tool: { name: string }) => tool.name).sort()).toEqual([
      "get_overview",
      "list_funding_sources",
      "list_purposes",
      "list_share_links",
      "list_transactions",
    ]);
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true });
      expect(tool.description).toBeTruthy();
    }
  });
});

describe("list_transactions", () => {
  it("gives every transaction, newest first, with what an edit needs", async () => {
    const page = await read("list_transactions");

    expect(ids(page.transactions)).toEqual(NEWEST_FIRST);
    expect(page.transactions[0]).toEqual({
      id: TXN.marXA.id,
      date: "2026-03-14T09:00",
      amount: 55000,
      note: "",
      purposeId: PURPOSE.x,
      fundingSourceId: FUNDING.a,
    });
    expect(page.matching).toEqual({ count: 6, total: 264000 });
    expect(page.nextCursor).toBeNull();
  });

  it.each([
    ["fromMonth", { fromMonth: "2026-03" }, [TXN.marXA.id], 55000],
    ["toMonth", { toMonth: "2026-01" }, [TXN.janXA.id], 11000],
    ["purposeId", { purposeId: PURPOSE.y }, [TXN.febYA.id], 44000],
    ["fundingSourceId", { fundingSourceId: FUNDING.b }, [TXN.febXB.id], 33000],
    [
      "all of them at once",
      {
        fromMonth: "2026-02",
        toMonth: "2026-02",
        purposeId: PURPOSE.x,
        fundingSourceId: FUNDING.a,
      },
      [TXN.febXA.id],
      22000,
    ],
  ])("narrows by %s", async (_name, filters, expected, total) => {
    const page = await read("list_transactions", filters);

    expect(ids(page.transactions)).toEqual(expected);
    expect(page.matching).toEqual({ count: expected.length, total });
  });

  it("pages through everything once, even where dates are the same", async () => {
    await db.insert(transactions).values(
      ["same-1", "same-2", "same-3"].map((id) => ({
        id,
        amount: 1000,
        note: "",
        date: TXN.febYA.date,
        purposeId: PURPOSE.y,
        fundingSourceId: FUNDING.a,
      }))
    );

    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const page = await read("list_transactions", {
        limit: 2,
        ...(cursor && { cursor }),
      });
      // The figures describe the whole selection, not the page.
      expect(page.matching).toEqual({ count: 9, total: 267000 });
      expect(page.transactions.length).toBeLessThanOrEqual(2);
      seen.push(...ids(page.transactions));
      cursor = page.nextCursor;
      pages += 1;
    } while (cursor && pages < 20);

    expect(pages).toBe(5);
    expect(new Set(seen).size).toBe(9);
    expect(seen).toHaveLength(9);
  });

  it("ends on a page that is exactly full", async () => {
    const page = await read("list_transactions", { limit: 6 });

    expect(page.transactions).toHaveLength(6);
    expect(page.nextCursor).toBeNull();
    // The control: one fewer leaves a row for the next page.
    expect(
      (await read("list_transactions", { limit: 5 })).nextCursor
    ).not.toBeNull();
  });

  it.each(["9999-12", "2026-12"])(
    "takes %s as an upper bound",
    async (toMonth) => {
      const { matching } = await read("list_transactions", { toMonth });

      expect(matching.count).toBe(6);
    }
  );

  it("finds nothing up to a month before all of them", async () => {
    const { matching } = await read("list_transactions", {
      toMonth: "0500-01",
    });

    expect(matching.count).toBe(0);
  });

  it("accepts its own cursor even after a mistyped date", async () => {
    await db.insert(transactions).values(
      ["odd-1", "odd-2"].map((id) => ({
        id,
        amount: 1000,
        note: "",
        date: "20226-03-01T09:00",
        purposeId: PURPOSE.y,
        fundingSourceId: FUNDING.a,
      }))
    );
    const first = await read("list_transactions", { limit: 7 });
    expect(ids(first.transactions).at(-1)).toMatch(/^odd-/);

    const second = await read("list_transactions", {
      limit: 7,
      cursor: first.nextCursor,
    });

    expect(ids(second.transactions)).toEqual(["odd-1"]);
  });

  it("keeps its place when the row it stopped at is gone", async () => {
    const first = await read("list_transactions", { limit: 2 });
    await db.delete(transactions).where(eq(transactions.id, TXN.febZA.id));

    const second = await read("list_transactions", {
      limit: 2,
      cursor: first.nextCursor,
    });

    expect(ids(second.transactions)).toEqual(NEWEST_FIRST.slice(2, 4));
  });

  it.each([
    ["purposeId", "dimensions.purpose.errors.notFound"],
    ["fundingSourceId", "dimensions.fundingSource.errors.notFound"],
  ])(
    "says so when %s names nothing, rather than finding nothing",
    async (field, key) => {
      const result = await call("list_transactions", { [field]: "no-such-id" });

      expect(result.isError).toBe(true);
      const { error } = JSON.parse(result.content[0].text);
      expect(error.key).toBe(key);
      // The catalog's own words, not the key again (ADR-0006).
      expect(error.message).toMatch(/^Không tìm thấy/);
    }
  );

  it.each([
    ["a filter it does not know", { purpose: PURPOSE.x }],
    ["a cursor it never gave", { cursor: "nonsense" }],
    ["a page of nothing", { limit: 0 }],
    ["a page too long to read", { limit: 100000 }],
  ])("refuses %s instead of ignoring it", async (_name, args) => {
    expect((await call("list_transactions", args)).isError).toBe(true);
  });
});

describe("a month that is not one", () => {
  it.each([
    ["list_transactions", { fromMonth: "2026-13" }],
    ["list_transactions", { toMonth: "03/2026" }],
    ["get_overview", { month: "2026-3" }],
  ])("is refused by %s in the catalog's words: %o", async (tool, args) => {
    const result = await call(tool, args);

    expect(result.isError).toBe(true);
    expect(JSON.parse(result.content[0].text)).toEqual({
      error: {
        key: "validation.monthFormat",
        message: messages.validation.monthFormat,
      },
    });
  });
});

describe("list_purposes and list_funding_sources", () => {
  beforeEach(async () => {
    await db
      .insert(purposes)
      .values({ id: "purpose-empty", name: "Mục trống" });
  });

  it("gives each Purpose its count and Gross cost, unused ones too", async () => {
    expect(await read("list_purposes")).toEqual({
      purposes: [
        {
          id: "purpose-empty",
          name: "Mục trống",
          transactionCount: 0,
          grossCost: 0,
        },
        {
          id: PURPOSE.x,
          name: "Mục X",
          transactionCount: 4,
          grossCost: 121000,
        },
        { id: PURPOSE.y, name: "Mục Y", transactionCount: 1, grossCost: 44000 },
        { id: PURPOSE.z, name: "Mục Z", transactionCount: 1, grossCost: 99000 },
      ],
    });
  });

  it("gives each Funding Source its count and total", async () => {
    expect(await read("list_funding_sources")).toEqual({
      fundingSources: [
        { id: FUNDING.a, name: "Nguồn A", transactionCount: 5, total: 231000 },
        { id: FUNDING.b, name: "Nguồn B", transactionCount: 1, total: 33000 },
      ],
    });
  });
});

describe("get_overview", () => {
  it("is what the overview screen shows for that month", async () => {
    const overview = await read("get_overview", { month: "2026-02" });

    expect(overview.total).toBe(198000);
    expect(overview).toEqual(await getOverview("2026-02"));
  });

  it("needs a month", async () => {
    expect((await call("get_overview")).isError).toBe(true);
  });
});

describe("list_share_links", () => {
  it("says what each link shares, but not the code that opens it", async () => {
    const result = await call("list_share_links");

    expect(JSON.parse(result.content[0].text)).toEqual({
      shareLinks: [
        {
          id: "link-1",
          name: "Test link",
          enabled: true,
          purposeIds: [PURPOSE.x, PURPOSE.y],
        },
      ],
    });
    expect(result.content[0].text).not.toContain(SHARE_CODE);
  });
});

describe("when something breaks", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps the details in the server's log", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    closeDatabase();
    process.env.DATABASE_URL = "/no/such/directory/secret-name.db";

    const result = await call("list_purposes");

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe('{"error":"internal_error"}');
    expect(logged).toHaveBeenCalled();
  });
});
