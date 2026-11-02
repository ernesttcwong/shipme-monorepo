# ADR 7: Supabase Postgres as the only database

## Context

The old system keeps its data in MySQL behind Strapi, and the Go invoice service reads Strapi's MySQL tables directly. The new dashboard already stores profiles in a Supabase Postgres project and generates its TypeScript types from that schema. ADR 2 retires Strapi, and ADR 3 puts every tenant in one database, so the data has to move once whichever database is chosen.

One engineer maintains the system. Supabase provides managed Postgres with backups, a table editor that replaces most of what the Strapi admin panel was used for, file storage, and row level security. The alternatives were to keep MySQL, which the new dashboard does not use and which would leave two engines in production, or to run Postgres on a hosting provider's managed database, which offers the database without the table editor or storage. Deployment is not yet decided, so the application may run in a different cloud from the database.

## Decision

We will keep all zoi3 data in one Supabase Postgres database and retire MySQL. Background jobs will also use this database for their queue.

## Status

Proposed.

## Consequences

There is one engine to back up, migrate, and monitor, and the table editor covers the admin tasks that Strapi's panel did. Existing ShipMe and KLD data must be exported from MySQL, transformed to the new schema with gun2 tenant ids, and loaded once, and the Go invoice service can no longer read Strapi's tables.

zoi3 depends on Supabase's availability, pricing, and limits, and leaving it means moving the database, its storage, and anything built on its APIs. Using Supabase's row level security for tenants still depends on gun2's auth provider, as ADR 3 states. If the application is hosted outside the database's region or cloud, every query pays network latency and egress.
