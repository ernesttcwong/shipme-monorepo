# PSS

See: [ADR-0013](../adr/0013-pss-scoped-by-origin-not-delivery-type.md), [ADR-0012](../adr/0012-stable-head-immutable-revisions-events.md)

## What

**PSS** is a peak / demand season surcharge: a per-kilogram (or equivalent) amount a tenant adds when quoting a `freight` rate card collection. It is not fuel surcharge. Legacy ShipMe called the table Vendor Country PSS and keyed it partly by `delivery_type`; zoi3 does not.

### Schedule identity

A PSS **schedule** is tenant-scoped and identified by:

- `origin_id` (ship-from context; same origins as rate cards)
- `vendor`
- `vendor_service`
- destination grain: country (`dest_code` / `country_alpha_2`) or zone when the tenant prices by zone

Optional `effective_from` / `effective_till` bound when the published revision applies. Missing PSS for a required freight quote fails the quote with a typed error (successor to legacy missing-PSS failures).

### Quote behavior

- **`freight` collections**: after base freight from the matched rate, add PSS × billable weight (and then fuel on the agreed base), matching the commercial breakdown operators expect.
- **`total` collections**: skip PSS in the breakdown; the all-in table amount is split into freight and fuel only.

Fuel surcharge remains a separate schedule (not specified here) updated by worker jobs.

### History

Operators edit draft PSS amounts and **publish** a revision. Quotes and shipments that used PSS pin the revision and row ids. Live quotes use the schedule head's `active_revision_id` filtered by effective interval at quote time.

## How

### Layers

```text
app/api/admin/pss...
  -> api/admin/pss-api
  -> svc/pss-svc
      -> dao/pss-*-dao
quote paths in rate-card / shipment svc call pss-svc for lookup
```

Scheduled scrapes or bulk imports enqueue worker jobs; the worker calls the same svc with an explicit tenant id.

### Data (logical)

- PSS schedule head (tenant + origin + vendor + service + dest grain)
- PSS revisions (insert-only on publish)
- PSS revision rows (`pss` amount, currency, weight unit)
- domain events on publish (shared table or PSS-specific)

### Admin surfaces

- list and edit schedules for an origin
- publish revision
- preview quote impact for a sample shipment shape
