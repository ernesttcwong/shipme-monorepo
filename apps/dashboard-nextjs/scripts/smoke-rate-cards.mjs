#!/usr/bin/env node
/**
 * Smoke test against a running next dev server (default http://127.0.0.1:3000).
 * Usage: node scripts/smoke-rate-cards.mjs [baseUrl]
 */

const base = process.argv[2] || "http://127.0.0.1:3000";
const headers = {
  "content-type": "application/json",
  "x-tenant-id": "local",
};

async function req(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `${method} ${path} → ${res.status}: ${JSON.stringify(json)}`,
    );
  }
  return json.data;
}

async function main() {
  console.log(`smoke against ${base}`);

  const origins = await req("GET", "/api/admin/rate-cards/origins");
  console.log("origins", origins.origins.length);

  const collections = await req("GET", "/api/admin/rate-cards/collections");
  const collectionId =
    collections.collections[0]?.collection_id || "rcc_smoke";
  console.log("collections", collections.collections.length, collectionId);

  if (!collections.collections[0]) {
    await req("PUT", "/api/admin/rate-cards/origins", {
      originId: "org_hk_wh",
      name: "HK WH",
      countryCode: "HK",
      isDefault: true,
    });
    await req("PUT", "/api/admin/rate-cards/collections", {
      collectionId,
      originId: "org_hk_wh",
      name: "Smoke DHL",
      vendor: "dhl",
      vendorService: "N",
      isPublic: true,
    });
  }

  await req("PUT", `/api/admin/rate-cards/collections/${collectionId}/rows`, {
    rows: [
      {
        pricingKind: "per_kg",
        weightFrom: 0.5,
        weightTill: 30,
        priceAmt: 90,
        destCode: "US",
        destCodeType: "country_alpha_2",
      },
    ],
  });
  console.log("draft saved");

  const published = await req(
    "POST",
    `/api/admin/rate-cards/collections/${collectionId}/publish`,
    { publishedBy: "smoke" },
  );
  console.log("published", published.revision.revision_id);

  const quote = await req("POST", "/api/admin/rate-cards/quote", {
    sourceId: "anon",
    billableWeight: 2,
    destCountryCode: "US",
  });
  console.log("quote", quote.price, "source", quote.rateSource);

  if (!quote.price?.amount) throw new Error("quote missing amount");
  console.log("OK");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
