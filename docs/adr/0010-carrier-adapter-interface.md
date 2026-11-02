# ADR 10: A shared carrier adapter interface

## Context

zoi3 books, rates, tracks, cancels, and schedules pickups through UPS, DHL, and FedEx. Each carrier exposes a different HTTP API, authentication scheme, and payload shape. The current ShipMe Strapi partner layer wraps those carriers behind one interface, but each partner file also owns order persistence, document upload, fuel scraping, and credential blocking, so the HTTP surface and the domain workflow are hard to separate. A greenfield rewrite could call each carrier from quote and order services directly, or keep one interface and put raw HTTP behind it.

Tenants bring their own carrier contracts, so the same shipment workflow must run against whichever credential the tenant selected. Operators and agents need one place to learn the five operations the platform supports, and a separate place to change a carrier's request mapping when that carrier changes its API.

## Decision

We will expose DHL, UPS, and FedEx through one TypeScript `Carrier` interface whose operations are `rate`, `order`, `track`, `cancel`, and `pickup`. Each carrier will have its own adapter under the service layer and its own HTTP client under the integration layer. Adapters map shared request and result types onto that carrier's API. Integration clients own authentication, paths, and raw requests only. Domain workflows such as choosing credentials, storing orders, and applying rate cards call the interface and do not import a carrier's HTTP client.

## Status

Proposed.

## Consequences

Adding a fourth carrier means a new adapter and client that satisfy the same five operations, without changing callers that already use the interface. Carrier-specific quirks stay in one directory per carrier, so a UPS path change does not force edits to DHL. Shared types cannot express every carrier option on day one, so adapters will omit or default fields the interface does not yet name, and some advanced ShipMe features such as paperless document upload stay outside the first interface. Live probing needs tenant or environment credentials, and missing credentials fail at the service boundary rather than inside the HTTP client.
