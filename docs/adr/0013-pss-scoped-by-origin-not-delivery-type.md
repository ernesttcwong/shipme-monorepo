# 0013 PSS scoped by origin, not delivery type

Status: accepted

## Context

Legacy ShipMe stores peak / demand season surcharge (PSS) per vendor, service, destination country, and `delivery_type` (`export` or `import` relative to Hong Kong). Quoting fails when a matching PSS row is missing. zoi3 already dropped `delivery_type` on rate card collections in favor of tenant **origins** (ADR-0011). Keeping `delivery_type` only on PSS would reintroduce the HK-centric axis for one surcharge table while the rest of pricing speaks in origins and destinations. Tenants beyond ShipMe do not share that home-country rule.

## Decision

We will store PSS as tenant-scoped surcharge schedules keyed by **origin**, **destination country** (or zone when the tenant uses zones), **vendor**, and **vendor service**, with an optional effective interval. We will not store `delivery_type` on PSS. A tenant that used to distinguish export and import PSS expresses that as different origins (or different destination rows), the same way rate card collections do.

## Consequences

Quote math for `freight` collections can add PSS after looking up the shipment origin and ship-to country without inferring export/import from Hong Kong. Migration from Strapi maps old export rows to the tenant's Hong Kong (or former hub) origin and old import rows to the foreign pickup origins the tenant defines. `total` (all-in) collections continue to skip PSS in the quote breakdown the same way legacy did, because the table price already embeds commercial all-in amounts. Operators edit PSS through draft/publish revisions under ADR-0012 so invoices can pin the surcharge revision in force at book time.
