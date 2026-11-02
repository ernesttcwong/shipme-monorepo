/**
 * HTTP E2E against a running Next.js server.
 * Skips when RATE_CARD_E2E_BASE is unset and localhost:3000 is unreachable.
 *
 * Steps follow packages/openapi/openapi.yaml operation order for local admin.
 */
import { describe, expect, it } from "vitest";

const configured = process.env.RATE_CARD_E2E_BASE;
const candidate = configured || "http://127.0.0.1:3000";

async function resolveBase(): Promise<string | null> {
  try {
    const res = await fetch(`${candidate}/api/admin/rate-cards/origins`, {
      headers: { "x-tenant-id": "local" },
    });
    if (res.ok || res.status === 400) return candidate;
  } catch {
    /* offline */
  }
  return configured ? candidate : null;
}

const base = await resolveBase();

async function api(
  method: string,
  path: string,
  body?: unknown,
  tenant = "http_e2e",
) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-tenant-id": tenant,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe.skipIf(!base)(`HTTP E2E rate cards (${base})`, () => {
  const tenant = `http_e2e_${Date.now()}`;
  const collectionId = `rcc_http_${Date.now()}`;
  const groupId = `grp_http_${Date.now()}`;
  const originId = `org_http_${Date.now()}`;
  const customerId = `cust_http_${Date.now()}`;

  it("step-by-step OpenAPI flow over HTTP", async () => {
    // origins.put
    let res = await api(
      "PUT",
      "/api/admin/rate-cards/origins",
      {
        originId,
        name: "HTTP origin",
        countryCode: "HK",
        isDefault: true,
      },
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.origin.origin_id).toBe(originId);

    // groups.put
    res = await api(
      "PUT",
      "/api/admin/rate-cards/groups",
      { groupId, name: "HTTP group", isPublic: true },
      tenant,
    );
    expect(res.status).toBe(200);

    // collections.put
    res = await api(
      "PUT",
      "/api/admin/rate-cards/collections",
      {
        collectionId,
        originId,
        name: "HTTP DHL",
        vendor: "dhl",
        vendorService: "N",
        isPublic: true,
        groupId,
      },
      tenant,
    );
    expect(res.status).toBe(200);

    // rows.put (draft)
    res = await api(
      "PUT",
      `/api/admin/rate-cards/collections/${collectionId}/rows`,
      {
        rows: [
          {
            pricingKind: "per_kg",
            weightFrom: 0.5,
            weightTill: 40,
            priceAmt: 80,
            destCode: "US",
            destCodeType: "country_alpha_2",
          },
        ],
      },
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.rows).toHaveLength(1);

    // publish.post
    res = await api(
      "POST",
      `/api/admin/rate-cards/collections/${collectionId}/publish`,
      { publishedBy: "http-e2e" },
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.revision.revision_id).toMatch(/^rccr_/);
    const revisionId = res.json.data.revision.revision_id as string;

    // revisions.get
    res = await api(
      "GET",
      `/api/admin/rate-cards/collections/${collectionId}/revisions`,
      undefined,
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.revisions[0].revision_id).toBe(revisionId);

    // rows.get?source=active
    res = await api(
      "GET",
      `/api/admin/rate-cards/collections/${collectionId}/rows?source=active`,
      undefined,
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.rows[0].rate_id).toMatch(/^rate_/);

    // assign.post
    res = await api(
      "POST",
      "/api/admin/rate-cards/assign",
      { sourceId: customerId, groupId },
      tenant,
    );
    expect(res.status).toBe(200);

    // quote.post
    res = await api(
      "POST",
      "/api/admin/rate-cards/quote",
      {
        sourceId: customerId,
        billableWeight: 2,
        destCountryCode: "US",
      },
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.price.amount).toBe(160);
    expect(res.json.data.rateSource).toBe("active");
    expect(res.json.data.row.pricing_kind).toBe("per_kg");
    expect(res.json.error).toBeUndefined();

    // events.get
    res = await api(
      "GET",
      `/api/admin/rate-cards/events?resourceId=${collectionId}`,
      undefined,
      tenant,
    );
    expect(res.status).toBe(200);
    expect(res.json.data.events[0].type).toBe(
      "rate_card_collection.published",
    );

    // Error shape: empty publish after clearing draft
    await api(
      "PUT",
      `/api/admin/rate-cards/collections/${collectionId}/rows`,
      { rows: [] },
      tenant,
    );
    res = await api(
      "POST",
      `/api/admin/rate-cards/collections/${collectionId}/publish`,
      {},
      tenant,
    );
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe("EMPTY_DRAFT");
    expect(res.json.error.message).toBeTruthy();
  });
});
