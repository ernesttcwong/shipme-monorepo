# ADR 3: One deployment and one database shared by all tenants

## Context

ShipMe and KLD run the same code today as separate deployments, each with its own backend, selected by a build-time environment variable. Branding differs only by removing the word "Shipme" from page strings. In the new system, zoi3 is one platform in gun2, Senxture's identity and tenant service, and ShipMe and KLD are tenants of zoi3. gun2 owns tenants and the people who sign in, and expects each connected product to store gun2's ids rather than mint its own.

More than five tenants are expected within two years, and one engineer maintains the system, so every separate deployment adds an upgrade and a migration run for that engineer. The platform operator needs to see and manage data across tenants, which separate databases would turn into cross-database work. A shared database puts every tenant's rows in the same tables, so a query that omits the tenant filter exposes one tenant's data to another. Row level security can enforce that filter only if the database accepts sessions issued by gun2, and gun2 has not chosen its auth provider.

## Decision

We will run one deployment and one Postgres database for all tenants. Every tenant-owned table will carry the tenant id issued by gun2, and every query will be scoped by it, except for queries made for platform operators.

## Status

Proposed.

## Consequences

Upgrades and migrations run once for all tenants, and platform-wide reporting is an ordinary query. Isolation depends on every tenant-owned query being scoped; a query that omits the tenant id leaks data, so the scoping needs tests. Whether row level security can enforce the scope as well depends on gun2's auth provider.

Load or an outage caused by one tenant affects every tenant. A tenant that later requires its own database for contractual reasons cannot be served by this design without a separate deployment. Existing ShipMe and KLD data must be merged into one database, and their identifiers may collide.
