# Agent instructions

## Cookbook

Shared methodology lives in the Senxture cookbook. Read it before adding ADRs, specs, or backend structure. Do not restate it here.

- Repo: https://github.com/Senxture-Technology-Limited/cookbook
- Local checkout (when present): `../../../../code/cookbook`

| Topic | Cookbook doc |
| --- | --- |
| ADR, spec, change records | [adr-and-spec](https://github.com/Senxture-Technology-Limited/cookbook/blob/main/docs/adr-and-spec.md) |
| Backend layers (`api` → `svc` → `dao`, integrations) | [backend-layers](https://github.com/Senxture-Technology-Limited/cookbook/blob/main/docs/backend-layers.md) |
| OpenAPI before SDK | [openapi-first](https://github.com/Senxture-Technology-Limited/cookbook/blob/main/docs/openapi-first.md) |
| How to adopt | [adopting](https://github.com/Senxture-Technology-Limited/cookbook/blob/main/docs/adopting.md) |

Before creating or editing files under `docs/adr/`, `docs/specs/`, or `docs/changes/`, follow the cookbook [adr-and-spec](https://github.com/Senxture-Technology-Limited/cookbook/blob/main/docs/adr-and-spec.md). Open an ADR only from a spec `See:` link or from the change that names it. Local pointer: [docs/specs/writing-adr-and-spec.md](docs/specs/writing-adr-and-spec.md).

## This repo (zoi3)

This monorepo is the **zoi3** platform (ShipMe and later tenants). Product decisions stay in this repo's `docs/`. Spec entry points live under `docs/specs/`.
