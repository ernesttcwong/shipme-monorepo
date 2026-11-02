# ADR 2: Retire Strapi as the application framework

## Context

The core API runs on Strapi 4.4.6. Strapi 4 reached end of life on 2026-04-30, and 4.26.2 is its final release. Shipping logic, carrier integrations, scheduled jobs, and authentication all run inside Strapi's lifecycle, while its admin panel sees little operational use.

Strapi 5 replaces the Entity Service with the Document Service and stores draft and published versions of an entry separately. Most operational content types, including shipment orders, credentials, and rate cards, use draft and publish, so an upgrade would rewrite the data access layer anyway and would still leave the system tied to a CMS that is being used as an application platform. The new dashboard already authenticates with Supabase, and Supabase Studio covers the direct data editing the admin panel was used for.

## Decision

We will not use Strapi in the new system. Domain data will live in Postgres tables managed by migrations, and shipping logic will be ordinary application code.

## Status

Accepted.

## Consequences

Each built-in Strapi capability needs a new owner. gun2 replaces users-permissions for sign-in and accounts, uploads go to storage directly, and scheduled jobs need a runtime chosen in a later ADR. Existing data must be migrated out of Strapi's tables once.

Operations staff will need admin screens in the dashboard, because Supabase Studio access is granted per project member rather than per business role, and is suited to engineers correcting data rather than to daily operations. Engineers lose Strapi's generated REST endpoints and write each endpoint by hand.
