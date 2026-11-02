# ADR 8: A Next.js app and a separate worker

## Context

Strapi currently serves the API and also runs scheduled tasks inside the same process: it polls for rate card imports every ten seconds, fetches fuel surcharges daily, and tracks orders every minute. The new dashboard is a Next.js app that serves both pages and HTTP routes. Its services build a Supabase client from request cookies, while its data access functions take the client as an argument.

A web app that scales to several instances runs any in-process schedule once per instance, and long jobs slow requests and are cut off when the app redeploys. Background jobs have no user session, so they cannot rely on row level security keyed to a signed-in user. The alternatives were to keep jobs inside Next.js, to use Supabase Edge Functions, which run on a Deno runtime that does not support multithreaded Node libraries such as sharp, which the current quotation code uses, and allows two seconds of CPU time per request, or to split out a separate API service, which adds another deployable for one engineer.

## Decision

We will build zoi3 as one Next.js app that serves pages and HTTP routes, and one long-running Node worker that runs queued and scheduled jobs from a Postgres-backed queue. Both will live in this monorepo and share business logic and data access through a common package.

## Status

Proposed.

## Consequences

Each schedule runs once regardless of how many web instances exist, uploads can enqueue work immediately instead of being polled for, and a slow carrier call does not hold up a page. The app and worker deploy separately but change together, so a shared package change can require both to redeploy.

The worker connects with privileged database access, so row level security does not protect it, and every worker query must carry the tenant id explicitly. The dashboard's current rule that the service-role key is used only for migrations no longer holds. Shared code cannot depend on request cookies or other Next.js-only APIs, so services that read the session must take their client from the caller.
