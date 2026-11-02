# Platform architecture

See: [ADR-0002](../adr/0002-retire-strapi.md), [ADR-0005](../adr/0005-platform-name-zoi3.md)

## What

zoi3 is a multi-tenant platform that logistics companies use to take shipping orders from their customers, price them, book them with carriers, track them, and invoice them under their own brand. ShipMe and KLD are its first tenants. It does not use Strapi.

### Naming

The platform name is written `zoi3`, lowercase with the tone digit, in English and Chinese text alike. Code, packages, and documents name the platform zoi3 and name ShipMe and KLD as tenants.

### Tenancy

See: [ADR-0003](../adr/0003-shared-multi-tenant-deployment.md)

- All tenants share one deployment and one database.
- Every tenant-owned row stores the gun2 tenant id.
- Every query on tenant-owned data filters by tenant id. Only queries made for platform operators may read across tenants.

### Identity

See: [ADR-0004](../adr/0004-identity-and-tenants-from-gun2.md)

- Platform operators, tenant operators, and tenant customers sign in through gun2.
- zoi3 renders its own login pages and calls gun2's API.
- zoi3 stores gun2 tenant ids and account ids, and keeps no passwords, sessions, or tenant registry of its own.

### Carriers

See: [ADR-0006](../adr/0006-tenants-bring-own-carrier-contracts.md), [ADR-0010](../adr/0010-carrier-adapter-interface.md)

- Each tenant connects its own carrier accounts and credentials.
- Each tenant sets the prices its customers pay. zoi3 calculates those prices from the tenant's rate cards and bills them on the tenant's behalf.
- zoi3 holds no carrier contract and sells no carrier rates.
- Carrier names, logos, and certification marks appear in zoi3 marketing only with that carrier's approval.
- UPS, DHL, and FedEx are reached through one adapter interface whose operations are rate, order, track, cancel, and pickup. Details live in [carriers](carriers.md).

### Rate cards

See: [ADR-0011](../adr/0011-rate-cards-collections-and-markup.md), [ADR-0012](../adr/0012-stable-head-immutable-revisions-events.md)

- Pricing covers worldwide lanes. Each tenant defines one or more ship-from origins. A **rate card** (collection) is one vendor, service, package type, and origin price table made of immutable published **rates**.
- Groups bundle collections so operators assign prices to customers in batch.
- Rates price destinations as a fixed total, a per-kilogram band, or a markup percentage over the cheapest applicable credential rate.
- There is no stored export/import delivery type.
- Details live in [rate-cards](rate-cards.md). Versioning rules live in [domain-versioning](domain-versioning.md).

### Shipments

See: [ADR-0014](../adr/0014-shipment-aggregate-and-splits.md)

- A shipment (send) is a tenant-scoped aggregate with status, snapshots, events, and commercial pins to rate and PSS revisions.
- Splits create child shipments under a parent id.
- Details live in [shipments](shipments.md).

### PSS

See: [ADR-0013](../adr/0013-pss-scoped-by-origin-not-delivery-type.md)

- Peak / demand season surcharge schedules are keyed by origin, destination, vendor, and service — not delivery type.
- Details live in [pss](pss.md).

### Domain versioning

See: [ADR-0012](../adr/0012-stable-head-immutable-revisions-events.md)

- Publishable catalogs and bookable aggregates use a stable head, immutable revisions or snapshots, and append-only events. Full event sourcing is not the system of record.
- Details live in [domain-versioning](domain-versioning.md).

### Data

See: [ADR-0007](../adr/0007-supabase-postgres-only-database.md)

- All zoi3 data lives in one Supabase Postgres database.
- The background job queue lives in the same database.

### Background jobs

See: [ADR-0008](../adr/0008-nextjs-app-and-separate-worker.md)

- Scheduled and long-running work runs in the worker, never in the web app.
- Each scheduled job runs once per schedule, regardless of how many web instances run.

### Invoices

See: [ADR-0009](../adr/0009-invoices-in-typescript-worker.md)

- Invoices are generated as worker jobs and are scoped to one tenant.
- Invoice amounts match those produced by the Go invoice service for the same inputs.

### Deployment

Not yet decided.

## How

### Components

| Component | Runtime | Responsibility |
| --- | --- | --- |
| Web app | Next.js | Pages and HTTP routes for operators and customers |
| Worker | Long-running Node process | Queued jobs, schedules, invoices |
| Domain package | TypeScript package | Business logic and data access shared by the web app and the worker |
| gun2 | External service | Sign-in, tenants, customers, memberships |
| Supabase | Managed Postgres | Data and the job queue |

The web app and the worker live in this monorepo and import the domain package. The domain package does not import Next.js-only APIs such as `next/headers`.

### Database access

- The web app uses a Supabase client built from the signed-in session, and passes that client to data access functions.
- The worker connects with privileged access and passes the tenant id into every query, because row level security does not apply to it.
- Data access functions take their client or connection from the caller.

### Carriers and rate cards

- Carrier HTTP clients live under `apps/dashboard-nextjs/src/integration/{dhl,ups,fedex}` and are only called from carrier adapters under `src/svc/carriers`.
- Rate card matching and fixed/per-kilogram pricing are pure functions under `src/svc/rate-cards`. Markup pricing calls the carrier adapters with the tenant's applicable credentials and multiplies the cheapest total by one plus the row markup.
- Publish, pin, and domain-event writes for rate cards, PSS, and shipments follow [domain-versioning](domain-versioning.md) once those tables exist; long-running imports and surcharge updates stay on the worker.

### Jobs

- The web app enqueues work, such as a rate card import, and responds without waiting for it.
- The worker consumes the queue and records each job's result for the web app to read.
- Recurring work, such as order tracking and fuel surcharge updates, is registered as queue schedules in the worker.

### Invoices

- An invoice job reads rate cards, assignments, discounts, zones, and fuel surcharges for one tenant through the domain package, and writes an Excel file.
- Until its output matches the Go service's output on existing invoices, the Go service keeps producing invoices for the old system.
