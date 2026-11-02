# 0006 Versioned rates, shipments, and PSS

## ADRs

- [ADR-0012](../../adr/0012-stable-head-immutable-revisions-events.md)
- [ADR-0013](../../adr/0013-pss-scoped-by-origin-not-delivery-type.md)
- [ADR-0014](../../adr/0014-shipment-aggregate-and-splits.md)

## Specs

- [domain-versioning](../../specs/domain-versioning.md)
- [shipments](../../specs/shipments.md)
- [pss](../../specs/pss.md)
- [rate-cards](../../specs/rate-cards.md)
- [platform-architecture](../../specs/platform-architecture.md)

## Delta

- Added `docs/specs/domain-versioning.md` with What head/revision/rate/events/tenancy and How layers, data shape, ids.
- Added `docs/specs/shipments.md` with What lifecycle, pins, splits, batch, carrier work and How layers, data, surfaces.
- Added `docs/specs/pss.md` with What schedule identity, quote behavior, history and How layers, data, admin surfaces.
- Modified `docs/specs/rate-cards.md` What for rate vs rate card, revisions, See links; How data and admin for transitional vs target revision tables.
- Modified `docs/specs/platform-architecture.md` What for rate cards, shipments, PSS, domain versioning; How carriers and rate cards for publish/pin/worker.
