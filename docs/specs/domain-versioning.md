# Domain versioning

See: [ADR-0012](../adr/0012-stable-head-immutable-revisions-events.md)

## What

Publishable catalogs and bookable aggregates share one history model across tenants.

### Resources in scope

| Product name | Stable head | What a revision freezes |
| --- | --- | --- |
| Rate card | Collection (`collection_id`) | The set of **rates** (priced rows) for that table |
| Rate card group | Group (`group_id`) | Membership list of collections (optional; may stay mutable if membership is only operational) |
| PSS schedule | Schedule keyed by origin + vendor + service (+ destination grain) | Surcharge amounts and effective bounds |
| Shipment (send) | Shipment (`shipment_id`) | Snapshots at draft, rated, booked, and later milestones — see [shipments](shipments.md) |

### Head versus revision

- The **head** is the long-lived object operators and APIs address. It stores tenant id, identity fields, draft flags, status where needed, and `active_revision_id` (or `current_snapshot_id` for shipments).
- A **revision** (catalog) or **snapshot** (shipment) is insert-only once published or sealed. Draft work may mutate a draft revision until publish.
- **Publish** (catalogs) inserts the revision and its leaves, then sets the head pointer in one transaction.
- **Pin**: a quote, shipment, or invoice that must reproduce money stores `revision_id` and leaf ids (`rate_id`, PSS row id). Live quoting without a pin reads `active_revision_id`.

### Rate versus rate card

- A **rate** is one immutable priced leaf inside a published collection revision (weight band, destination, pricing kind, amounts). Public id `rate_…`.
- A **rate card** is the collection head plus its active revision: one vendor, service, package type, and origin table that contains many rates. Details live in [rate-cards](rate-cards.md).
- Natural keys (destination, weight band, kind) match lanes across revisions for operator diffs. Commercial pins use `rate_id`, not the natural key alone.

### Events

Domain events are append-only rows: public id `evt_…`, tenant id, type, resource type, resource id, payload, actor (gun2 account id when known), created at, optional unique `idempotency_key`. They feed timelines and make webhook or worker retries safe. Rebuilding current state from events alone is not required.

### Tenancy and actors

Every head, revision, leaf, and event row stores the gun2 tenant id. Platform-operator queries may cross tenants; all other queries filter by tenant. Publish and status changes record the gun2 account id when a person acted.

## How

### Layers

```text
app/api/...  ->  api/...  ->  svc (publish, transition, pin)
                              ->  dao (heads, revisions, events)
worker jobs  ->  same svc/dao (no next/headers)
```

Publish, status transition, and pin rules live in svc. Routes only parse and authorize. Carrier or Stripe-shaped webhooks verify signatures in integrations, then call svc with an idempotency key.

### Data shape (logical)

- `*_heads` or existing entity tables extended with `active_revision_id` / `current_snapshot_id`
- `*_revisions` or `*_snapshots` (insert-only when sealed)
- leaf tables FK to revision/snapshot
- `domain_events` (shared) or per-aggregate event tables if query patterns diverge

Exact table names for rate cards and PSS are named in those specs when migrations land. Until then, mutable `rate_cards` rows remain transitional.

### Ids

Public ids use a short prefix and high-entropy suffix as text (`rcc_`, `rate_`, `pss_`, `shp_`, `evt_`, revision prefixes as needed), consistent with the cookbook and gun2.
