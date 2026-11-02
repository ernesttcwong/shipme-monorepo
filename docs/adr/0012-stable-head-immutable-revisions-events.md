# 0012 Stable head, immutable revisions, and append-only events

Status: accepted

## Context

zoi3 operators must manage rate cards, shipments (sends), and peak season surcharges (PSS) with a recoverable history: what was published, what a customer was quoted, and what was booked. A greenfield rewrite can choose among full event sourcing (state only from replaying events), in-place mutable rows with timestamps, or a Stripe-style resource model (stable object id, current state on a head, immutable published versions, append-only domain events for audit and async work).

No local project named Sheetme was available. The closest Stripe-plus-Next.js reference under Senxture is the syncao booking app's Checkout and webhook routes, which update documents in place and do not store webhook event ids for idempotency. gun2 mints prefixed public ids. The cookbook keeps HTTP thin and domain rules in svc. Legacy ShipMe stores some audit as partner request/response rows and quotation history, but rate card rows are replaced without revision identity. Full event sourcing would force every read path through projections and would slow delivery of the shared multi-tenant Postgres schema already chosen in ADR-0007.

## Decision

We will model publishable and bookable domain objects as a **stable head**, **immutable published revisions** (or snapshots), and **append-only domain events**. We will not adopt full event sourcing as the system of record, and we will not treat in-place overwrite of published catalog data as history.

Each resource keeps a long-lived public id (prefix plus entropy, tenant-scoped). Operators edit a draft; **publish** inserts a new revision (or snapshot) and points the head at it inside one transaction. Published revisions are insert-only. Quotes, shipments, and invoices that must freeze commercial terms store the **revision id** and the **rate id** (or other leaf id) they used. Domain events (`evt_…`) record what happened for timelines, support, and idempotent webhook or worker handling; they are not required to rebuild current state.

Rejected alternative: full event sourcing lost because operational UIs and SQL reporting need a current head without maintaining a second projection stack for every entity. Rejected alternative: mutable published rows lost because quotes and invoices cannot prove which numbers were live at book time.

## Consequences

Rate cards, PSS schedules, and shipments share one vocabulary and the same dao patterns. Migrations grow revision and event tables beside heads. Publish and status transitions live in svc, not route handlers. Workers consume events or queue jobs for long work (imports, surcharge scrapes, tracking). Syncao-style webhooks are acceptable only if they first insert an idempotent event (or use an idempotency key) before mutating a head. Existing `rate_cards` rows that update in place are transitional until a change lands the revision schema described in the domain-versioning and rate-cards specs.
