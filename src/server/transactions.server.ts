import "server-only";
import { eq } from "drizzle-orm";
import type { DatabaseTransaction } from "@/lib/db";
import { transactions } from "@/lib/db/schema";
import type { TransactionInput } from "@/lib/schemas";
import {
  FUNDING_SOURCE_DIMENSION,
  PURPOSE_DIMENSION,
  dimensionExists,
} from "@/server/dimensions.server";
import { actionError } from "@/i18n/keys";
import type { ActionState } from "@/lib/types";

/**
 * The writes to a Transaction, each inside a database transaction its caller
 * opened. See `dimensions.server.ts` for why they take the handle, and for what
 * a caller running several has to do when one is refused.
 *
 * They take input that has already been parsed, and check no session: both
 * belong to whoever calls them.
 */

const NOT_FOUND = actionError("errors.transactions.notFound");

/**
 * Both dimensions must name something that exists.
 *
 * That is all there is to check about them. The rule that a transaction could
 * only attach to a *leaf* is gone with the hierarchy (ADR-0001): every Purpose
 * is attachable, which is the point — the tree's leaf level was the Purpose
 * dimension all along, and its non-leaf level was the Funding Source.
 *
 * Checked here rather than left to the foreign keys so the caller gets an
 * `ActionState` naming the missing dimension instead of a raw SQLite throw.
 */
function missingDimension(
  tx: DatabaseTransaction,
  data: TransactionInput
): ActionState | null {
  if (!dimensionExists(tx, PURPOSE_DIMENSION, data.purposeId)) {
    return {
      success: false,
      error: actionError(PURPOSE_DIMENSION.errors.notFound),
    };
  }
  if (!dimensionExists(tx, FUNDING_SOURCE_DIMENSION, data.fundingSourceId)) {
    return {
      success: false,
      error: actionError(FUNDING_SOURCE_DIMENSION.errors.notFound),
    };
  }
  return null;
}

function transactionExists(tx: DatabaseTransaction, id: string): boolean {
  const [row] = tx
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.id, id))
    .limit(1)
    .all();
  return Boolean(row);
}

/** `id` works as it does for `createDimension`. */
export function insertTransaction(
  tx: DatabaseTransaction,
  data: TransactionInput,
  id?: string
): ActionState {
  const missing = missingDimension(tx, data);
  if (missing) return missing;

  tx.insert(transactions)
    .values({ ...data, id })
    .run();
  return { success: true };
}

/**
 * An id that names nothing is refused here and in `removeTransaction`, not
 * passed over: an UPDATE or DELETE that matches no row is no error to SQLite,
 * so the caller would be told that something was saved or removed.
 *
 * It is checked before the dimensions, which may be gone as well once nothing
 * pointed at them. The missing transaction is then the thing to report.
 */
export function changeTransaction(
  tx: DatabaseTransaction,
  id: string,
  data: TransactionInput
): ActionState {
  if (!transactionExists(tx, id)) return { success: false, error: NOT_FOUND };
  const missing = missingDimension(tx, data);
  if (missing) return missing;

  tx.update(transactions).set(data).where(eq(transactions.id, id)).run();
  return { success: true };
}

export function removeTransaction(
  tx: DatabaseTransaction,
  id: string
): ActionState {
  if (!transactionExists(tx, id)) return { success: false, error: NOT_FOUND };
  tx.delete(transactions).where(eq(transactions.id, id)).run();
  return { success: true };
}
