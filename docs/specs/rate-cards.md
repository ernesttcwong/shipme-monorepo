# Rate cards

See: [ADR-0011](../adr/0011-rate-cards-collections-and-markup.md), [ADR-0012](../adr/0012-stable-head-immutable-revisions-events.md), [ADR-0006](../adr/0006-tenants-bring-own-carrier-contracts.md)

## What

A tenant prices customer shipments with rate cards for lanes anywhere in the world. The model has to be sufficient for that work. It does not have to reproduce the old ShipMe export/import labels.

### Rate and rate card

- A **rate** is one priced leaf: weight band, destination, pricing kind, and amounts. After publish it is immutable and addressable as `rate_…`.
- A **rate card** is a **collection**: one price table for a vendor, service, package type, and origin, made of many rates. The collection head is the long-lived id operators assign and quote against.
- A **group** is a named set of collections. Operators assign a group to customers so many people receive the same batch of tables.

Cross-cutting publish and pin rules live in [domain-versioning](domain-versioning.md). Peak season surcharge used with `freight` collections lives in [pss](pss.md).

An **origin** is the ship-from context a price table uses. That may be a warehouse the tenant operates, or any other named ship-from the tenant chooses to price (for example a foreign pickup point). Collection **rows** (rates) cover destinations as countries or zones, with no limit to one home country. Quoting picks the origin for the shipment, resolves the customer's collection assignments for that origin, matches one destination rate, and calculates the customer price.

There is no stored export/import delivery type. A tenant that used to keep separate outbound and inbound workbooks expresses that as different origins, different destination rows, or a markup row that rates the real ship-from and ship-to.

### Origins

Each tenant has one or more origins. An origin stores at least a stable id, display name, country code, and enough address fields to rate and book with carriers when the quote calls a carrier. Exactly one origin per tenant may be marked default. Quotes that omit an origin id use the default.

### Collection identity

A collection head stores:

- `origin_id` (tenant origin)
- vendor (`dhl`, `ups`, `fedex`, or another tenant vendor id)
- vendor service code
- package type (null means the general packaging case)
- collection type `freight` or `total` (all-in amounts that later split fuel)
- `active_revision_id` once a revision has been published

### Revisions

Operators edit a draft revision (or draft overlay). **Publish** inserts an immutable revision and its rates, then points `active_revision_id` at that revision. Live quotes read the active revision. Shipments and invoices that must freeze price store `collection_id`, `revision_id`, and matched `rate_id` values. Until the revision migration exists, the implementation may still replace mutable `rate_cards` rows; that path is transitional and must not be treated as durable history.

### Row pricing kinds

| Kind | Weight band | Stored amount | Customer price |
| --- | --- | --- | --- |
| `fixed` | `weight_from == weight_till` | money | that money, only when billable weight equals the band |
| `per_kg` | `weight_from < weight_till`, or `weight_till` null | money per kg | amount × billable weight, rounded up to two decimal places; open bands have no upper bound |
| `markup` | optional band that still gates which weight the row covers | percentage as a fraction (for example `0.15` is 15%) | cheapest applicable credential `rate` total × (1 + markup), rounded up to two decimal places |

Destination matching uses `dest_code` / `dest_code_type` (`country_alpha_2` or `zone`) on each row, preferring an exact country match over a zone match when both exist. The destination is the shipment's ship-to country or mapped zone.

### Markup quoting

When the matched row kind is `markup`, the quote:

1. Loads the credentials that apply to that collection's vendor and service for the tenant (and any tighter credential scope the assignment carries later).
2. Calls `Carrier.rate` for each credential with ship-from taken from the origin and ship-to from the shipment.
3. Picks the quote with the lowest total amount in a comparable currency.
4. Multiplies by `(1 + markup)`.
5. Returns both the customer price and the chosen credential rate so margin stays visible.

If no credential returns a usable rate, the markup quote fails. Fixed and per-kilogram quotes do not call the carrier.

### Assignment

- Assigning a **group** to a customer creates a group assignment and a collection assignment for every collection in the group.
- Quoting reads **collection** assignments, filtered to the shipment origin. If the customer has none for that origin, public collections for that origin may be used as a fallback. A customer with assignments does not fall back to public tables when those assignments miss.

## How

### Layers

```text
app/api/admin/rate-cards...
  -> api/admin/rate-card-api
  -> svc/rate-card-svc
      -> dao/rate-cards (memory store in v1; Supabase dao later)
      -> svc/carriers (markup quotes only)
```

HTTP paths and schemas are defined in [`packages/openapi/openapi.yaml`](../../packages/openapi/openapi.yaml). Pure pricing and row matching live in `svc/rate-cards/pricing.ts` so the worker and the web app share the same rules.

### Data

Postgres tables (all tenant-scoped):

- `shipping_origins`
- `rate_card_groups`
- `rate_card_collections` (includes `origin_id`; later `active_revision_id`)
- `rate_card_group_members` (`owned` or `linked`)
- `rate_cards` (transitional mutable rows: weight band, destination, `pricing_kind`, `price_amt`, `markup`)
- Target after ADR-0012 migration: `rate_card_collection_revisions` plus immutable rate leaves FK to `revision_id`
- `rate_card_group_assignments`
- `rate_card_assignments`

### Admin surfaces

- list and update origins
- list and update groups and collections
- edit draft rates; publish a collection revision (replace-all draft remains acceptable until publish exists)
- assign and unassign a group to a customer source
- quote a shipment shape against a customer's assignments (including markup; PSS when freight)
