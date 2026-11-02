# ADR 6: Tenants bring their own carrier contracts

## Context

ShipMe and KLD hold their own contracts with carriers such as UPS, DHL, and FedEx, sell shipping to their customers at their own prices, and invoice those customers. The current ShipMe system stores rate cards, assigns them to customers, and generates invoices from them. zoi3 is the software those tenants use to take orders, price them, book them with carriers, and bill their customers.

Shipping platforms follow one of three models. Shipium connects only the customer's own carrier contracts and states that it does not resell UPS contracts. ShipStation and ShipGenius offer the customer's own contracts and also discounted rates that the platform negotiated with carriers. atoship, a white-label platform, lets its tenants use their own contracts or resell atoship's rates.

UPS admits a software vendor to UPS Ready only if the vendor agrees to refrain from resale of UPS rates. UPS's standard technology agreement limits use of its APIs to a customer's own shipments and excludes providing transportation or logistics services to a third party unless UPS allows it in writing. DHL does not let a third party request API credentials on a customer's behalf. Reselling rates would make Senxture a party to carrier contracts, carrier invoices, and weight adjustments for every tenant.

## Decision

We will connect each tenant's own carrier accounts and will not negotiate, hold, or resell carrier rates ourselves. Tenants set their own prices for their customers, and zoi3 calculates and bills those prices on the tenant's behalf.

## Status

Proposed.

## Consequences

Senxture can apply to UPS Ready and similar carrier programs without conflicting with their resale terms, and it carries no carrier invoices, credit risk, or weight-adjustment disputes. Each tenant needs its own carrier contracts and credentials before it can ship, so zoi3 cannot serve a small company that has no carrier account, and it cannot earn a margin on postage.

Whether a tenant may use a carrier's API to ship for its own customers depends on that tenant's agreement with the carrier, not on zoi3, so onboarding has to ask tenants to confirm that permission. Carrier names, logos, and certification marks can appear in zoi3's marketing only with each carrier's approval.
