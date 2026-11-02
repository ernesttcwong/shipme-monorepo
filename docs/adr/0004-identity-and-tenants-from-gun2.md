# ADR 4: Identity and tenants from gun2

## Context

zoi3 needs sign-in for three groups of people: platform operators who run zoi3, tenant operators who run a tenant such as ShipMe or KLD, and the tenants' customers. The old system signed people in with Strapi's users-permissions, and the new dashboard has started to sign them in with Supabase Auth in zoi3's own project.

gun2 is Senxture's service for this layer. Its ADR-0022, ADR-0023, and ADR-0025 in the gun2-monorepo repository make it provide register, login, sessions, and password reset for all three groups, and own tenants, customers, and the memberships that link operators to tenants. Connected products render their own login pages and call gun2's headless API. gun2 has not chosen its auth provider and has not yet been built. Moving Strapi users into zoi3's Supabase Auth now would mean moving them a second time once gun2's login exists.

## Decision

We will use gun2 for sign-in and for tenant, customer, and membership records. zoi3 will render its own login pages, call gun2 to sign people in, and store gun2's tenant and account ids on its own rows. zoi3 will not keep its own credential store, and Strapi users will be migrated to gun2 rather than to zoi3's Supabase Auth.

## Status

Proposed.

## Consequences

zoi3 does not build or maintain credentials, sessions, password reset, tenant management, or domain verification.

zoi3 cannot sign anyone in until gun2's login exists, so gun2's login is on zoi3's critical path, and every sign-in to zoi3 fails while gun2 is down. The dashboard's Supabase Auth login and the Strapi user migration script stop being the target and must be replaced. How a platform operator signs into zoi3's own admin screens, rather than gun2's console, is not yet defined in gun2.
