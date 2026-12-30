import "server-only";
import { eq } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { z } from "zod";
import { actionError, type ActionError, type MessageKey } from "@/i18n/keys";
import { writeTransaction, type DatabaseTransaction } from "@/lib/db";
import {
  purposes,
  shareLinkPurposes,
  shareLinks,
  transactions,
} from "@/lib/db/schema";
import { saveSnapshot } from "@/lib/db/snapshot";
import {
  fundingSourceSchema,
  purposeSchema,
  transactionSchema,
} from "@/lib/schemas";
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

/**
 * Batches of the app's own writes, for an AI client (ADR-0006).
 *
 * Each operation is one the admin has in the UI and runs through the same
 * function, so a rule cannot hold in one place and not in the other. A merge or
 * a split is a batch the client composes, not an operation here.
 *
 * The schema below checks shapes. Rules with a message of their own, such as an
 * amount above zero, are checked per operation by the app's schemas, so that
 * they are refused in the catalog's words and with the operation's position.
 */

const REF_PREFIX = "new:";

const ref = z
  .string()
  .regex(/^new:[\w-]{1,50}$/)
  .describe(
    `A name of your choice for what this creates, starting with "${REF_PREFIX}". Later operations in the batch use it in place of the id.`
  );
const id = z.string().min(1);

/** A real minute, local time. The length keeps out a "Z", which zod allows. */
const date = z.iso.datetime({ local: true, precision: -1 }).length(16);

/**
 * Whole dong for what is written, as the UI's amount field allows. What is
 * already stored is matched as any number, so a fraction can be corrected.
 */
const amount = z.int();

const changed = <T extends z.ZodType>(from: z.ZodType<z.output<T>>, to: T) =>
  z.strictObject({ from, to });

const transactionChanges = z
  .strictObject({
    // What is stored may be mistyped, and has to be nameable to be corrected.
    date: changed(z.string(), date),
    amount: changed(z.number(), amount),
    note: changed(z.string(), z.string()),
    purposeId: changed(z.string(), id),
    fundingSourceId: changed(z.string(), id),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Change something");

const rename = changed(z.string(), z.string());

const operation = z.discriminatedUnion("op", [
  z.strictObject({
    op: z.literal("create_transaction"),
    ref,
    date,
    amount,
    note: z.string(),
    purposeId: id,
    fundingSourceId: id,
  }),
  z.strictObject({
    op: z.literal("update_transaction"),
    id,
    changes: transactionChanges,
  }),
  z.strictObject({
    op: z.literal("delete_transaction"),
    id,
    expect: z.strictObject({
      date: z.string(),
      amount: z.number(),
      note: z.string(),
      purposeId: z.string(),
      fundingSourceId: z.string(),
    }),
  }),
  z.strictObject({ op: z.literal("create_purpose"), ref, name: z.string() }),
  z.strictObject({ op: z.literal("rename_purpose"), id, name: rename }),
  z.strictObject({ op: z.literal("delete_purpose"), id, name: z.string() }),
  z.strictObject({
    op: z.literal("create_funding_source"),
    ref,
    name: z.string(),
  }),
  z.strictObject({ op: z.literal("rename_funding_source"), id, name: rename }),
  z.strictObject({
    op: z.literal("delete_funding_source"),
    id,
    name: z.string(),
  }),
]);

type Operation = z.output<typeof operation>;

export const operationsSchema = z.array(operation).min(1).max(500);

/**
 * What the user agreed to make visible, as the preview listed it. A bare "yes"
 * would also cover a link the admin enabled or widened after the preview.
 */
export const acknowledgementSchema = z.array(
  z.strictObject({ id, startsSharing: z.array(z.int().min(0)) })
);

type Acknowledgement = z.output<typeof acknowledgementSchema>;

/** Thrown to undo the whole batch; the tool answers with what it carries. */
export class ChangesRefused extends Error {
  constructor(
    readonly error: ActionError,
    readonly details: Record<string, unknown> = {}
  ) {
    super(error.key);
  }
}

const DIMENSIONS = {
  purpose: { ...PURPOSE_DIMENSION, schema: purposeSchema },
  fundingSource: { ...FUNDING_SOURCE_DIMENSION, schema: fundingSourceSchema },
};

type DimensionKind = keyof typeof DIMENSIONS;
type Kind = DimensionKind | "transaction";

/** The fields of a Transaction that name something else. */
const REFERENCES: Record<string, DimensionKind> = {
  purposeId: "purpose",
  fundingSourceId: "fundingSource",
};

type Op<Name extends Operation["op"]> = Extract<Operation, { op: Name }>;

/** One batch, on its way through its database transaction. */
class Batch {
  private readonly refs = new Map<string, { kind: Kind; id: string }>();
  /** For each Transaction, the last operation that touched it. */
  readonly touchedBy = new Map<string, number>();
  private position = 0;

  constructor(private readonly tx: DatabaseTransaction) {}

  run(operations: Operation[]): void {
    for (const [position, op] of operations.entries()) {
      this.position = position;
      this.perform(op);
    }
  }

  created(): Record<string, string> {
    return Object.fromEntries([...this.refs].map(([ref, { id }]) => [ref, id]));
  }

  private perform(op: Operation): void {
    switch (op.op) {
      case "create_transaction":
        return this.createTransaction(op);
      case "update_transaction":
        return this.updateTransaction(op);
      case "delete_transaction":
        return this.deleteTransaction(op);
      case "create_purpose":
        return this.create("purpose", op.ref, op.name);
      case "rename_purpose":
        return this.rename("purpose", op.id, op.name);
      case "delete_purpose":
        return this.delete("purpose", op.id, op.name);
      case "create_funding_source":
        return this.create("fundingSource", op.ref, op.name);
      case "rename_funding_source":
        return this.rename("fundingSource", op.id, op.name);
      case "delete_funding_source":
        return this.delete("fundingSource", op.id, op.name);
    }
  }

  private createTransaction(op: Op<"create_transaction">): void {
    const data = this.parse(transactionSchema, {
      date: op.date,
      amount: op.amount,
      note: op.note,
      purposeId: this.resolve("purpose", op.purposeId),
      fundingSourceId: this.resolve("fundingSource", op.fundingSourceId),
    });
    const id = this.define(op.ref, "transaction");
    this.check(insertTransaction(this.tx, data, id));
    this.touchedBy.set(id, this.position);
  }

  private updateTransaction(op: Op<"update_transaction">): void {
    const id = this.resolve("transaction", op.id);
    const next: Record<string, unknown> = { ...this.transaction(id) };
    for (const [field, { from, to }] of Object.entries(op.changes)) {
      this.expect(field, from, next[field]);
      const kind = REFERENCES[field];
      next[field] = kind ? this.resolve(kind, String(to)) : to;
    }
    const data = this.parse(transactionSchema, next);
    this.check(changeTransaction(this.tx, id, data));
    this.touchedBy.set(id, this.position);
  }

  private deleteTransaction(op: Op<"delete_transaction">): void {
    const id = this.resolve("transaction", op.id);
    const current: Record<string, unknown> = this.transaction(id);
    for (const [field, expected] of Object.entries(op.expect)) {
      this.expect(field, expected, current[field]);
    }
    this.check(removeTransaction(this.tx, id));
    this.touchedBy.set(id, this.position);
  }

  private create(kind: DimensionKind, ref: string, given: string): void {
    const { name } = this.parse(DIMENSIONS[kind].schema, { name: given });
    const id = this.define(ref, kind);
    this.check(createDimension(this.tx, DIMENSIONS[kind], name, id));
  }

  private rename(
    kind: DimensionKind,
    given: string,
    { from, to }: { from: string; to: string }
  ): void {
    const id = this.resolve(kind, given);
    this.expect("name", from, this.nameOf(kind, id));
    const { name } = this.parse(DIMENSIONS[kind].schema, { name: to });
    this.check(renameDimension(this.tx, DIMENSIONS[kind], id, name));
  }

  private delete(kind: DimensionKind, given: string, expected: string): void {
    const id = this.resolve(kind, given);
    this.expect("name", expected, this.nameOf(kind, id));
    this.check(deleteDimension(this.tx, DIMENSIONS[kind], id));
  }

  /** The current values of a Transaction, or a refusal when it is gone. */
  private transaction(id: string) {
    const row = this.tx
      .select({
        date: transactions.date,
        amount: transactions.amount,
        note: transactions.note,
        purposeId: transactions.purposeId,
        fundingSourceId: transactions.fundingSourceId,
      })
      .from(transactions)
      .where(eq(transactions.id, id))
      .get();
    return row ?? this.refuse(actionError("errors.transactions.notFound"));
  }

  private nameOf(kind: DimensionKind, id: string): string {
    const { table, errors } = DIMENSIONS[kind];
    const row = this.tx
      .select({ name: table.name })
      .from(table)
      .where(eq(table.id, id))
      .get();
    return row ? row.name : this.refuse(actionError(errors.notFound));
  }

  /** The id behind a ref, or the id itself. */
  private resolve(kind: Kind, idOrRef: string): string {
    if (!idOrRef.startsWith(REF_PREFIX)) return idOrRef;
    const target = this.refs.get(idOrRef);
    return target?.kind === kind
      ? target.id
      : this.refuse(actionError("errors.changes.unknownRef"), { ref: idOrRef });
  }

  private define(ref: string, kind: Kind): string {
    if (this.refs.has(ref)) {
      this.refuse(actionError("errors.changes.duplicateRef"), { ref });
    }
    const id = uuidv7();
    this.refs.set(ref, { kind, id });
    return id;
  }

  /** The precondition: a value is still what the client last read. */
  private expect(field: string, expected: unknown, current: unknown): void {
    const kind = REFERENCES[field];
    const wanted = kind ? this.resolve(kind, String(expected)) : expected;
    if (wanted === current) return;
    this.refuse(actionError("errors.changes.stale"), {
      field,
      expected,
      current,
    });
  }

  /**
   * The input schema has settled every type, so what is left to fail here is a
   * rule of the app's, and those all carry a key.
   */
  private parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    const [issue] = result.error.issues;
    return this.refuse({ key: issue.message as MessageKey });
  }

  private check(result: ActionState): void {
    if (result.success) return;
    if (!result.error) throw new Error("A write was refused without a reason");
    this.refuse(result.error);
  }

  private refuse(error: ActionError, details = {}): never {
    throw new ChangesRefused(error, { op: this.position, ...details });
  }
}

/** What each Share Link covers and, while it is enabled, shows. */
function readSharing(tx: DatabaseTransaction) {
  const links = tx
    .select({
      id: shareLinks.id,
      name: shareLinks.name,
      enabled: shareLinks.enabled,
    })
    .from(shareLinks)
    .orderBy(shareLinks.id)
    .all();
  const scope = tx
    .select({
      linkId: shareLinkPurposes.shareLinkId,
      id: purposes.id,
      name: purposes.name,
    })
    .from(shareLinkPurposes)
    .innerJoin(purposes, eq(purposes.id, shareLinkPurposes.purposeId))
    .all();
  const shown = tx
    .select({ linkId: shareLinks.id, id: transactions.id })
    .from(shareLinks)
    .innerJoin(
      shareLinkPurposes,
      eq(shareLinkPurposes.shareLinkId, shareLinks.id)
    )
    .innerJoin(
      transactions,
      eq(transactions.purposeId, shareLinkPurposes.purposeId)
    )
    .where(eq(shareLinks.enabled, true))
    .all();
  return links.map((link) => ({
    ...link,
    purposes: scope
      .filter((row) => row.linkId === link.id)
      .map(({ id, name }) => ({ id, name })),
    transactions: new Set(
      shown.filter((row) => row.linkId === link.id).map((row) => row.id)
    ),
  }));
}

type Sharing = ReturnType<typeof readSharing>;

/**
 * What a batch does to each Share Link it affects.
 *
 * A Transaction is named by the position of the last operation on it: there
 * always is one, since no operation changes what a link covers other than by
 * deleting a Purpose that has no Transactions left. Ids would be several times
 * longer, and one being created has none to give in a preview.
 */
function compareSharing(
  before: Sharing,
  after: Sharing,
  touchedBy: Map<string, number>
) {
  const positions = (ids: Set<string>) =>
    [...ids].map((id) => touchedBy.get(id)!).sort((a, b) => a - b);

  // The same links in the same order: no operation adds, removes or edits one.
  return before
    .map(({ id, name, enabled, ...was }, index) => {
      const is = after[index];
      const left = new Set(is.purposes.map((purpose) => purpose.id));
      return {
        id,
        name,
        enabled,
        startsSharing: positions(is.transactions.difference(was.transactions)),
        stopsSharing: positions(was.transactions.difference(is.transactions)),
        losesPurposes: was.purposes.filter((purpose) => !left.has(purpose.id)),
      };
    })
    .filter(
      (link) =>
        link.startsSharing.length +
          link.stopsSharing.length +
          link.losesPurposes.length >
        0
    );
}

/** Carries out a batch and says what it did, or throws to undo it. */
function perform(tx: DatabaseTransaction, operations: Operation[]) {
  const before = readSharing(tx);
  const batch = new Batch(tx);
  batch.run(operations);
  const after = readSharing(tx);
  const affected = compareSharing(before, after, batch.touchedBy);

  // Only links this batch emptied: one that was empty already is not its doing.
  const emptied = before.filter(
    ({ purposes }, index) =>
      purposes.length > 0 && after[index].purposes.length === 0
  );
  if (emptied.length > 0) {
    throw new ChangesRefused(actionError("errors.changes.emptiesShareLink"), {
      shareLinks: emptied.map(({ id, name }) => ({ id, name })),
    });
  }
  return { created: batch.created(), shareLinks: affected };
}

/** Runs a write and takes it back, so what it reports is what would happen. */
function dryRun<T>(run: (tx: DatabaseTransaction) => T): T {
  const undo = new Error("dry run");
  let result: { value: T } | undefined;
  try {
    writeTransaction((tx) => {
      result = { value: run(tx) };
      throw undo;
    });
  } catch (error) {
    if (error !== undo) throw error;
  }
  return result!.value;
}

export function previewChanges(operations: Operation[]) {
  const { shareLinks } = dryRun((tx) => perform(tx, operations));
  return {
    ops: operations.length,
    shareLinks,
    needsAcknowledgement: !isAgreed(shareLinks, []),
  };
}

function isAgreed(
  shareLinks: ReturnType<typeof compareSharing>,
  acknowledged: Acknowledgement
): boolean {
  return shareLinks.every((link) => {
    const agreed = acknowledged.find(({ id }) => id === link.id);
    return link.startsSharing.every((position) =>
      agreed?.startsSharing.includes(position)
    );
  });
}

/**
 * The dry run comes first so that a batch that will be refused takes no
 * snapshot: each one pushes out the oldest, and ten refusals would leave none
 * from before the last real change.
 */
export function applyChanges(
  operations: Operation[],
  acknowledged: Acknowledgement
) {
  const run = (tx: DatabaseTransaction) => {
    const { created, shareLinks } = perform(tx, operations);
    if (!isAgreed(shareLinks, acknowledged)) {
      throw new ChangesRefused(actionError("errors.changes.newExposure"), {
        shareLinks,
      });
    }
    return { created, shareLinks };
  };
  dryRun(run);
  const snapshot = saveSnapshot();
  return { ops: operations.length, ...writeTransaction(run), snapshot };
}
