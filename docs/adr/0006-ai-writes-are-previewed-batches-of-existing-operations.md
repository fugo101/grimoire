# AI writes are previewed, atomic batches of the existing operations

Date: 2026-12-02

## Status

Accepted and built.

## Context

Over long use the data drifts in several ways:

- Purposes or Funding Sources are duplicated under near-identical names.
- Transactions sit under the wrong Purpose or Funding Source.
- One Purpose has grown to cover several distinct things and should be split.
- Notes are inconsistent.
- The occasional amount or date was mistyped.

An AI client reading the data through MCP (ADR-0005) can spot all of these. The question is how it is allowed to change anything, given that the app has no undo.

## Decision

- **There are no Merge or Split operations.** The MCP tools expose only the operations the app already has:
  - create, update and delete a Transaction;
  - create, rename and delete a Purpose or Funding Source.

  Merging or splitting is a script the AI composes out of those operations. Neither is a domain concept, and neither appears in `CONTEXT.md`.
- **Share Links are read-only through MCP.** What the admin shares stays a human decision, made in the UI.
- **Writes happen only through `preview_changes(ops)` / `apply_changes(ops)`.**
  - Nothing is stored server-side between the two calls. `apply_changes` receives the same list that was previewed.
  - Each op carries preconditions on the current values it expects: a changed value names what it was, and a deletion names the values of what it deletes. The scope of a Share Link is not a precondition; the preview and the result of applying report it. If any precondition no longer holds, the whole batch is refused.
  - A batch runs in one SQLite transaction and holds at most 500 ops.
  - Ops that create an entity carry a temporary `ref`, which later ops in the same batch use in place of the id. The server generates the real id.
- **`apply_changes` always requires a human.** It is marked `_meta["anthropic/requiresUserInteraction"]` and is never allow-listed. As a result, non-interactive runs cannot write.
- **The preview reports, per Share Link, which Transactions would start and stop being Shared Transactions.** Apply refuses any batch that:
  - newly shares a Transaction without an explicit `acknowledgeNewExposure`. *Clarified when built:* it repeats the links and Transactions the preview listed, so that agreeing does not extend to a link enabled in the meantime; or
  - leaves any Share Link with zero Purposes. *Clarified when built:* a link that had none already does not block a batch, and the preview refuses this too, since such a batch could never be applied.
- **A snapshot is taken before every apply.** `VACUUM INTO` writes into `snapshots/` inside the data volume, and the 10 most recent are kept. A batch that would be refused is found out by a dry run first and takes no snapshot, so refusals cannot push out the useful ones.

## Considered options

- **Dedicated Merge and Split operations.** Rejected. They would be new domain mechanisms the UI does not have, with their own rules to keep consistent. Composing the existing operations keeps one set of rules.

  The cost is that a merge's effects, such as a Share Link silently losing a Purpose or reassigned Transactions becoming shared, are not visible from any single op. That is why the preview reports them, and why apply blocks the dangerous ones.
- **Direct writes, one op per tool call.** Rejected. A split touches hundreds of Transactions. That would mean hundreds of permission prompts, with no atomicity and no whole-batch view of the effects.

## Consequences

- The existing operations cannot be composed today. The dimension mutations are `async` and each opens its own transaction, while better-sqlite3 transactions must be synchronous.
  - Each operation's core therefore becomes a synchronous function that takes a `tx`.
  - The Server Actions (after `requireAuthForAction`) and the MCP ops (after the ADR-0005 guard) are both thin wrappers over it, so every domain rule lives in one place.
- `updateTransaction` and `deleteTransaction` currently report success for an id that does not exist. The shared core returns `errors.notFound` instead, and this changes the UI's behaviour too.
- Tools return errors as the catalog key together with its Vietnamese text. Under ADR-0004, handing an error to the AI is the moment it is displayed.
