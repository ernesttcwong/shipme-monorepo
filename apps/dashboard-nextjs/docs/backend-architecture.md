# Dashboard backend architecture

The dashboard is a Next.js full-stack application. Backend code lives in the
same app and follows this dependency direction:

```text
app/api route.ts
  -> api
    -> svc
      -> dao
      -> integration
    -> utils/common
```

## Layers

- `src/app/api`: Next.js Route Handlers. These files only connect an HTTP method
  to an API adapter.
- `src/api`: Access surfaces grouped by caller: `public`, `user`, `admin`, and
  `auth`. They parse requests, call services, and format HTTP responses.
- `src/svc`: Domain services. Carrier order, tracking, rating, cancel, and
  pickup share one `Carrier` interface; DHL, UPS, and FedEx each have an
  adapter under `src/svc/carriers`. Rate card matching and pricing live under
  `src/svc/rate-cards`.
- `src/dao`: Database access only. DAOs accept a Supabase client so the caller's
  session and Row Level Security remain effective.
- `src/integration`: Third-party HTTP clients. Each carrier has its own
  directory (`dhl`, `ups`, `fedex`) for auth, paths, and raw requests. Supabase
  client construction also lives here.
- `src/utils/common`: General-purpose helpers with no ShipMe business rules.

## Carriers

`src/svc/carriers/carrier.ts` is the only place that chooses a carrier. Each
adapter maps the shared request types onto that carrier's API and calls the
matching integration client. Credentials come from environment variables for
now (tenant credential storage comes later).

- DHL Express MyDHL API: Basic auth, `/rates`, `/shipments`, `/tracking`,
  `/pickups`
- UPS REST: OAuth client-credentials, rating `v2409`, shipping `v2409`,
  track `v1`, pickup creation `v2409`
- FedEx REST: OAuth client-credentials, `/rate/v1/rates/quotes`,
  `/ship/v1/shipments`, `/track/v1/trackingnumbers`, `/pickup/v1/pickups`

Probe the adapters with:

- `GET /api/admin/carriers`
- `POST /api/admin/carriers/{dhl|ups|fedex}/{rate|order|track|cancel|pickup}`

## Rate cards

Rate card origins, groups, collections, rows, assignments, and quote live under
`/api/admin/rate-cards/*`. Collections are scoped to a tenant origin. There is
no delivery_type. Pricing kinds are `fixed`, `per_kg`, and `markup`. Markup
rates from the origin address and multiplies the cheapest credential total by
`(1 + markup)`. Until gun2 tenancy lands, every rate-card request must pass
`tenantId` in the body, query string, or `x-tenant-id` header.

- `GET|PUT /api/admin/rate-cards/origins`
- `GET|PUT /api/admin/rate-cards/groups`
- `GET|PUT /api/admin/rate-cards/collections` (`?originId=` optional filter)
- `GET|PUT /api/admin/rate-cards/collections/{collectionId}/rows`
- `POST /api/admin/rate-cards/assign`
- `POST /api/admin/rate-cards/unassign`
- `POST /api/admin/rate-cards/quote`

## API scopes

- `/api/public/*`: no session required.
- `/api/auth/*`: creates or ends a Supabase-backed session.
- `/api/user/*`: requires an active, unblocked profile.
- `/api/admin/*`: additionally requires `profiles.role = 'admin'`.

Route Handlers are public network endpoints even when their folder is named
`user` or `admin`. Every protected service must call `requireCurrentProfile`;
folder names alone do not provide authorization.

## Supabase boundaries

- Supabase Auth owns credentials, email confirmation, and sessions.
- `public.profiles` owns ShipMe-specific user data.
- Browser sessions are stored in secure cookies by `@supabase/ssr`.
- `src/proxy.ts` refreshes sessions; layouts and services still perform the
  authorization checks.
- The service-role key is migration-only and must never be imported by browser
  or normal request-handling code.
