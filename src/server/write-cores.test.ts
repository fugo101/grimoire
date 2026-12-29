import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { db, writeTransaction, type DatabaseTransaction } from "@/lib/db";
import {
  fundingSources,
  purposes,
  shareLinkPurposes,
  transactions,
} from "@/lib/db/schema";
import type { ActionState } from "@/lib/types";
import {
  FUNDING_SOURCE_DIMENSION,
  PURPOSE_DIMENSION,
  createDimension,
  deleteDimension,
  renameDimension,
} from "@/server/dimensions.server";
import {
  changeTransaction,
  insertTransaction,
  removeTransaction,
} from "@/server/transactions.server";
import { FUNDING, PURPOSE, TXN, seedTwoDimensions } from "@/test/fixtures";
import { withTempDatabase } from "@/test/temp-db";

/**
 * The writes, several to one database transaction — what ADR-0006 needs of
 * them and what the Server Actions, one write each, never show.
 */
withTempDatabase("write-cores-test", seedTwoDimensions);

type Write = (tx: DatabaseTransaction) => ActionState;

/** Runs every write or, once one is refused, none; returns that refusal. */
function runTogether(...writes: Write[]): ActionState {
  let refusal: ActionState | undefined;
  try {
    writeTransaction((tx) => {
      for (const write of writes) {
        const result = write(tx);
        if (result.success) continue;
        refusal = result;
        throw new Error("refused");
      }
    });
  } catch (error) {
    if (!refusal) throw error;
  }
  return refusal ?? { success: true };
}

type Seeded = (typeof TXN)[keyof typeof TXN];

const moveTo =
  (row: Seeded, purposeId: string): Write =>
  (tx) =>
    changeTransaction(tx, row.id, {
      amount: row.amount,
      date: row.date,
      note: "",
      fundingSourceId: row.fundingSourceId,
      purposeId,
    });

function everything() {
  return {
    purposes: db.select().from(purposes).all(),
    fundingSources: db.select().from(fundingSources).all(),
    scope: db.select().from(shareLinkPurposes).all(),
    transactions: db.select().from(transactions).all(),
  };
}

const purposeOf = (id: string) =>
  everything().transactions.find((row) => row.id === id)?.purposeId;

describe("writes sharing one database transaction", () => {
  it("splits a Purpose: a write can use the Purpose an earlier one created", () => {
    const result = runTogether(
      (tx) =>
        createDimension(tx, PURPOSE_DIMENSION, "Mục tách ra", "purpose-new"),
      moveTo(TXN.febXA, "purpose-new"),
      moveTo(TXN.febXB, "purpose-new")
    );

    expect(result).toEqual({ success: true });
    expect(everything().purposes).toContainEqual(
      expect.objectContaining({ id: "purpose-new", name: "Mục tách ra" })
    );
    expect(purposeOf(TXN.febXA.id)).toBe("purpose-new");
    expect(purposeOf(TXN.febXB.id)).toBe("purpose-new");
    // The part that was not split off stays.
    expect(purposeOf(TXN.janXA.id)).toBe(PURPOSE.x);
  });

  it("merges two Purposes: the emptied one can go once its rows have moved", () => {
    const result = runTogether(moveTo(TXN.febYA, PURPOSE.x), (tx) =>
      deleteDimension(tx, PURPOSE_DIMENSION, PURPOSE.y)
    );

    expect(result).toEqual({ success: true });
    expect(purposeOf(TXN.febYA.id)).toBe(PURPOSE.x);
    expect(everything().purposes.map((row) => row.id)).not.toContain(PURPOSE.y);
  });

  it("lets a write use the Transaction an earlier one created", () => {
    const row = {
      amount: 12345,
      note: "",
      date: "2026-04-01T08:30",
      purposeId: PURPOSE.x,
      fundingSourceId: FUNDING.a,
    };

    const result = runTogether(
      (tx) => insertTransaction(tx, row, "txn-new"),
      (tx) => changeTransaction(tx, "txn-new", { ...row, purposeId: PURPOSE.z })
    );

    expect(result).toEqual({ success: true });
    expect(purposeOf("txn-new")).toBe(PURPOSE.z);
  });

  it("undoes every kind of write when a later one is refused", () => {
    const before = everything();
    const writes: Write[] = [
      (tx) => createDimension(tx, FUNDING_SOURCE_DIMENSION, "Nguồn mới"),
      (tx) => renameDimension(tx, PURPOSE_DIMENSION, PURPOSE.x, "Mục X mới"),
      (tx) =>
        insertTransaction(tx, {
          amount: 12345,
          note: "",
          date: "2026-04-01T08:30",
          purposeId: PURPOSE.x,
          fundingSourceId: FUNDING.a,
        }),
      (tx) => removeTransaction(tx, TXN.janXA.id),
      moveTo(TXN.febYA, PURPOSE.x),
      // Takes the Purpose out of the seeded share link's scope as well.
      (tx) => deleteDimension(tx, PURPOSE_DIMENSION, PURPOSE.y),
    ];

    const refused = runTogether(...writes, (tx) =>
      removeTransaction(tx, "no-such-transaction")
    );

    expect(refused).toEqual({
      success: false,
      error: { key: "errors.transactions.notFound" },
    });
    expect(everything()).toEqual(before);

    // The control: without the refused write the same ones all take effect, so
    // it was the refusal that undid them.
    expect(runTogether(...writes)).toEqual({ success: true });
    const after = everything();
    expect(after.fundingSources).toHaveLength(before.fundingSources.length + 1);
    expect(after.purposes.map((row) => row.name).sort()).toEqual([
      "Mục X mới",
      "Mục Z",
    ]);
    expect(after.scope.map((row) => row.purposeId)).toEqual([PURPOSE.x]);
    expect(after.transactions.map((row) => row.amount)).toContain(12345);
    expect(after.transactions.map((row) => row.id)).not.toContain(TXN.janXA.id);
  });
});

describe("writeTransaction", () => {
  /** Whether another process could start writing right now. */
  function othersCanWrite(): boolean {
    const other = new Database(process.env.DATABASE_URL, { timeout: 0 });
    try {
      other.exec("BEGIN IMMEDIATE; ROLLBACK");
      return true;
    } catch (error) {
      expect(error).toMatchObject({ code: "SQLITE_BUSY" });
      return false;
    } finally {
      other.close();
    }
  }

  it("holds the write lock from the start, before anything is read", () => {
    // Taken only at the first write, the lock would be asked for from inside a
    // read, where SQLite fails at once instead of waiting for its turn.
    expect(writeTransaction(() => othersCanWrite())).toBe(false);

    // The controls: a plain transaction does not hold it yet, and the lock is
    // let go afterwards.
    expect(db.transaction(() => othersCanWrite())).toBe(true);
    expect(othersCanWrite()).toBe(true);
  });
});
