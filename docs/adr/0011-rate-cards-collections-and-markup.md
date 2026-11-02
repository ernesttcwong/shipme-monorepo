# ADR 11: Rate card collections, groups, origins, and markup rows

## Context

Tenants sell shipping to their customers at prices they set, while carrier cost comes from each tenant's own carrier credentials. The old ShipMe system labeled each price table as export or import relative to a hard-coded Hong Kong home, and matched the "other end" of the lane as a country or zone. Industry parcel platforms such as Shipium and ShipStation instead bind rates to an explicit ship-from origin and a destination, and allow several origins per organization.

zoi3 is a greenfield rewrite whose pricing has to cover worldwide lanes. Keeping export and import as stored collection fields would preserve an HK-centric axis and would force later tenants to speak in ShipMe's old labels. Storing a ship-from origin and a destination, and dropping delivery type, is enough for those lanes: a tenant can still price outbound and inbound differently by choosing origins and destinations, without the platform requiring that split.

Three commercial patterns still appear when operators edit rows: a fixed amount for an exact weight, a per-kilogram amount for a weight range, and a markup percentage over the cheapest applicable credential rate at quote time.

## Decision

We will model rate cards around tenant **origins**, not export/import delivery types. A collection is one vendor, service, package type, and **origin** price table. Rows price destinations as country or zone codes. A group remains a named set of collections assigned to customers in batch. A row uses one of three pricing kinds: fixed total, per-kilogram, or markup over the cheapest applicable credential rate. We will not store `delivery_type` on collections, and we will not assign individual weight rows to customers.

## Status

Proposed.

## Consequences

Operators can price from several warehouses without pretending one of them is "import." Quote and live carrier rating share the same from-address idea: the selected origin. Old ShipMe export and import workbooks become two (or more) origin-scoped collections when data is migrated by hand or by a one-off script; there is no automatic delivery-type field to map. Tenants must define at least one origin before a collection can exist. Markup quotes use the origin address as ship-from when calling carriers, so missing origin address fields block markup the same way missing credentials do.
