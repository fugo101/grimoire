"use server";

import { z } from "zod";
import { writeTransaction } from "@/lib/db";
import { transactionSchema, type TransactionInput } from "@/lib/schemas";
import { requireAuthForAction } from "@/server/auth-guard";
import {
  changeTransaction,
  insertTransaction,
  removeTransaction,
} from "@/server/transactions.server";
import type { ActionState } from "@/lib/types";

export async function createTransaction(
  input: TransactionInput
): Promise<ActionState> {
  const authError = await requireAuthForAction();
  if (authError) return authError;

  const data = transactionSchema.parse(input);
  return writeTransaction((tx) => insertTransaction(tx, data));
}

export async function updateTransaction(
  id: string,
  input: TransactionInput
): Promise<ActionState> {
  const authError = await requireAuthForAction();
  if (authError) return authError;
  z.string().min(1).parse(id);

  const data = transactionSchema.parse(input);
  return writeTransaction((tx) => changeTransaction(tx, id, data));
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  const authError = await requireAuthForAction();
  if (authError) return authError;
  z.string().min(1).parse(id);

  return writeTransaction((tx) => removeTransaction(tx, id));
}
