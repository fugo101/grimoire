import "server-only";
import { and, count, desc, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  getFundingSources,
  getPurposes,
  transactionConditions,
} from "@/lib/db/queries";
import { transactions } from "@/lib/db/schema";
import type { TransactionSearch } from "@/lib/search-params";

/**
 * Reads for the MCP tools that no screen needs: pages of the ledger rather
 * than all of it, and what each entry of a dimension adds up to.
 */

const total = sql<number>`coalesce(sum(${transactions.amount}), 0)`;

/** The last row of a page: everything after it, newest first, comes next. */
export type LedgerPosition = { date: string; id: string };

/**
 * One page of the transactions under these filters, newest first, with the
 * count and total of everything the filters match.
 *
 * A page starts after a row rather than at a number, so one added or deleted
 * between two pages neither repeats a row nor skips one. `id` settles rows
 * that share a minute, which `date` alone would leave in no order at all.
 */
export async function getTransactionPage(
  filters: TransactionSearch,
  { after, limit }: { after?: LedgerPosition; limit: number }
) {
  const matching = and(...transactionConditions(filters));
  const [[summary], rows] = await Promise.all([
    db.select({ count: count(), total }).from(transactions).where(matching),
    db
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
        note: transactions.note,
        purposeId: transactions.purposeId,
        fundingSourceId: transactions.fundingSourceId,
      })
      .from(transactions)
      .where(
        and(
          matching,
          after &&
            sql`(${transactions.date}, ${transactions.id}) < (${after.date}, ${after.id})`
        )
      )
      .orderBy(desc(transactions.date), desc(transactions.id))
      // One more than asked for, only to learn whether there is a next page.
      .limit(limit + 1),
  ]);
  return {
    matching: summary,
    rows: rows.slice(0, limit),
    hasMore: rows.length > limit,
  };
}

/** Each entry with its transactions counted and summed, unused ones at zero. */
async function withTotals<T extends { id: string; name: string }>(
  entries: T[],
  column: typeof transactions.purposeId | typeof transactions.fundingSourceId
) {
  const sums = await db
    .select({ id: column, transactionCount: count(), total })
    .from(transactions)
    .groupBy(column);
  const byId = new Map(sums.map((sum) => [sum.id, sum]));
  return entries.map(({ id, name }) => ({
    id,
    name,
    transactionCount: byId.get(id)?.transactionCount ?? 0,
    total: byId.get(id)?.total ?? 0,
  }));
}

export async function getPurposesWithTotals() {
  return withTotals(await getPurposes(), transactions.purposeId);
}

export async function getFundingSourcesWithTotals() {
  return withTotals(await getFundingSources(), transactions.fundingSourceId);
}
