# Carriers

See: [ADR-0010](../adr/0010-carrier-adapter-interface.md), [ADR-0006](../adr/0006-tenants-bring-own-carrier-contracts.md)

## What

zoi3 talks to DHL Express, UPS, and FedEx through one `Carrier` interface. The supported operations are:

| Operation | Meaning |
| --- | --- |
| `rate` | Return one or more service quotes for a shipment shape |
| `order` | Place a shipment with the carrier and return tracking and labels |
| `track` | Return tracking status and events |
| `cancel` | Void or cancel a created shipment when the carrier allows it |
| `pickup` | Schedule a pickup and return a confirmation number |

Each tenant uses its own carrier credentials. Until tenant credential storage exists, adapters read sandbox credentials from environment variables.

## How

### Layers

```text
app/api/admin/carriers...
  -> api/admin/carrier-api
    -> svc/carrier-svc
      -> svc/carriers/{dhl,ups,fedex}
        -> integration/{dhl,ups,fedex}
```

- `svc/carriers/types.ts` defines the shared request and result types and the `Carrier` interface.
- `svc/carriers/carrier.ts` is the only registry that maps a carrier id to an adapter.
- `integration/{carrier}/client.ts` owns OAuth or Basic auth, base URLs, and HTTP paths.
- `integration/carrier-http.ts` is the shared fetch helper and token cache.

### Probe routes

- `GET /api/admin/carriers` lists carriers, supported operations, and whether credentials are configured.
- `POST /api/admin/carriers/{dhl\|ups\|fedex}/{rate\|order\|track\|cancel\|pickup}` runs one operation. Missing credentials return `SERVICE_NOT_CONFIGURED`. A carrier HTTP error returns `CARRIER_ERROR` with the provider status and body.

### Carrier HTTP surfaces

| Carrier | Auth | Primary paths |
| --- | --- | --- |
| DHL | Basic | `/rates`, `/shipments`, `/tracking`, `DELETE /shipments/{id}`, `/pickups` |
| UPS | OAuth client credentials | rating and shipping `v2409`, track `v1`, pickup creation `v2409` |
| FedEx | OAuth client credentials | `/rate/v1/rates/quotes`, `/ship/v1/shipments`, `/track/v1/trackingnumbers`, `PUT .../cancel`, `/pickup/v1/pickups` |

Default bases are DHL MyDHL test, UPS CIE, and FedEx sandbox. Override with `DHL_BASE_URL`, `UPS_BASE_URL`, and `FEDEX_BASE_URL`.
