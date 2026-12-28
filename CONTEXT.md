# Grimoire

A self-hosted personal expense tracker used by a single admin, with a Vietnamese UI and VND amounts. This context describes the shared language of recording and rolling up spending.

> This glossary names concepts, never the admin's own data. The concrete Purposes and Funding Sources live in the database; do not enumerate them here, in ADRs, in issues, or in tests — this repository is public.

## Language

### The two dimensions of a transaction

Every **Transaction** is described by two **independent** dimensions: what the money was used for (**Purpose**) and which pot it came out of (**Funding Source**). The two are orthogonal — knowing one tells you nothing about the other.

**Transaction**:
An amount of money spent at a point in time, always stored as a positive number. Every Transaction is an outflow — this context has no concept of income, not even for entries whose note reads like money coming back in. Every amount is in Vietnamese đồng: there is no other currency, and the language the UI is shown in changes only how an amount is written, never what it is denominated in.
_Avoid_: Expense record, entry, khoản chi

**Purpose** (UI: _Mục đích chi_):
What the money was used for. Answers "what was it spent on?". A flat set with no hierarchy.
_Avoid_: Category, danh mục, loại chi

**Funding Source** (UI: _Nguồn tiền_):
The pot the money was drawn from. Answers "where did the money come from?". A flat set, independent of Purpose.
_Avoid_: Parent category, danh mục cha, group

### How totals are rolled up

**Gross cost**:
The total spent on a Purpose, summed across every Funding Source. This is the default figure shown for a Purpose.
_Avoid_: Total, net

**Funding split**:
A Gross cost broken down by the Funding Sources that paid for it. The parts always add back up to exactly the Gross cost: they are slices of one figure, never separately computed figures that could disagree with it. Self-paid share and Covered share are readings of a Funding split.
_Avoid_: Breakdown, allocation

**Self-paid share**:
The part of a Gross cost drawn from Funding Sources the admin paid out of their own pocket.
_Avoid_: Net spend, real cost, out-of-pocket

**Covered share**:
The part of a Gross cost drawn from Funding Sources supplied by someone else — a reimbursement or a gift.
_Avoid_: Reimbursed portion, discount

### Sharing

**Share Link**:
A code that grants read-only access, without signing in, to the Transactions of a set of Purposes. Its scope is Purposes only — never Funding Sources (ADR-0002).
_Avoid_: Public link, share code

**Shared Transaction**:
A Transaction whose Purpose is in the scope of at least one enabled Share Link, and which therefore appears on a Public Report. Being shared follows from the Transaction's Purpose alone: changing a Transaction's Purpose can start or stop sharing it without touching any Share Link.
_Avoid_: Public transaction, exposed transaction

**Public Report**:
What a Share Link's reader sees: the Transactions within the link's scope. Opening it always shows current data — it is never a snapshot frozen when the link was made, nor a cached copy that lags behind the admin's changes.
_Avoid_: Shared report, snapshot
