# Shipments

See: [ADR-0014](../adr/0014-shipment-aggregate-and-splits.md), [ADR-0012](../adr/0012-stable-head-immutable-revisions-events.md), [ADR-0010](../adr/0010-carrier-adapter-interface.md)

## What

A **shipment** (UI may say send) is one customer shipping request under a tenant. It holds parties, packages, chosen service, status, commercial pins, and links to carrier bookings and tracking.

### Lifecycle

The head carries a small status set with transitions enforced in svc (exact enum lands with the first migration). Typical path: draft → rated → submitted → booked → in transit → delivered (plus cancel and exception paths). Each important transition writes a **snapshot** and a **domain event**.

### Commercial pins

When a shipment is rated or booked, it stores:

- rate card **collection id** and **revision id**
- matched **rate id**(s)
- **PSS revision** and row ids when the quote used PSS
- carrier credential id used for markup or booking when applicable

Live re-quotes without a pin read the collection's `active_revision_id`. Historical display and invoices use the pins.

### Splits

See: [ADR-0014](../adr/0014-shipment-aggregate-and-splits.md)

A parent shipment may spawn **child** shipments with `parent_shipment_id`. Each child has its own status, snapshots, events, and carrier ids. The parent remains the commercial root for customer history and batch approval.

### Batch create

Creating many shipments together stores a batch id on each head. Batch quote may share fuel surcharge lookups per vendor; each shipment still pins its own rates.

### Carrier work

Order, track, cancel, and pickup go through the carrier adapter interface. Partner HTTP request/response bodies are stored append-only, keyed by shipment id (and detail id when a child books separately).

## How

### Layers

```text
app/api/user|admin/shipments...
  -> api/.../shipment-api
  -> svc/shipment-svc
      -> dao/shipment-*-dao
      -> svc/rate-card-svc (quote)
      -> svc/carriers (book, track, …)
worker (track schedules, label jobs)
  -> same svc/dao
```

### Data (logical)

- `shipments` — head: tenant, customer refs, status, parent/batch ids, pin columns, `current_snapshot_id`
- `shipment_snapshots` — insert-only sealed views of addresses, packages, and quote breakdown
- `shipment_events` — timeline
- `shipment_partner_calls` — append-only carrier I/O (successor to Strapi partner-request-response)

### Surfaces

- customer: create draft, rate, submit, list, track
- tenant admin: approve, book, split, cancel, inspect events and partner calls
