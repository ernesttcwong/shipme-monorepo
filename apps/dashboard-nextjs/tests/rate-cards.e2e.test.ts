/**
 * Step-by-step end-to-end against the domain (memory store).
 * Mirrors the OpenAPI admin flow without requiring a running HTTP server.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const dataDir = mkdtempSync(path.join(tmpdir(), "zoi3-rate-cards-"));
process.env.RATE_CARD_DATA_FILE = path.join(dataDir, "store.json");
process.env.RATE_CARD_NO_SEED = "1";

const { resetRateCardMemoryStore } = await import(
  "@/dao/rate-cards/memory-store"
);
const {
  assignRateCardGroup,
  listDomainEvents,
  listRateCardCollections,
  listRateCardRevisions,
  listRateCardRows,
  publishRateCardCollection,
  quoteFromRateCards,
  replaceRateCardRows,
  unassignRateCardGroup,
  upsertRateCardCollection,
  upsertRateCardGroup,
  upsertShippingOrigin,
} = await import("@/svc/rate-card-svc");

const TENANT = "tenant_e2e";

describe("E2E rate card management (domain steps)", () => {
  beforeAll(async () => {
    await resetRateCardMemoryStore({ seedLocal: false });
  });

  beforeEach(async () => {
    await resetRateCardMemoryStore({ seedLocal: false });
  });

  it("walks origin → group → collection → draft → publish → assign → quote → republish", async () => {
    // 1. Origin (default)
    const origin = await upsertShippingOrigin({
      tenantId: TENANT,
      originId: "org_e2e_hk",
      name: "E2E HK",
      countryCode: "HK",
      city: "Hong Kong",
      line1: "1 Test Pier",
      isDefault: true,
    });
    expect(origin.is_default).toBe(true);

    // 2. Group
    const group = await upsertRateCardGroup({
      tenantId: TENANT,
      groupId: "grp_e2e",
      name: "E2E group",
      isPublic: false,
    });
    expect(group.group_id).toBe("grp_e2e");

    // 3. Collection linked to group
    const collection = await upsertRateCardCollection({
      tenantId: TENANT,
      collectionId: "rcc_e2e_dhl",
      originId: origin.origin_id,
      name: "E2E DHL",
      vendor: "dhl",
      vendorService: "N",
      isPublic: false,
      groupId: group.group_id,
    });
    expect(collection.active_revision_id).toBeNull();

    // 4. Draft rates
    const draft = await replaceRateCardRows({
      tenantId: TENANT,
      collectionId: collection.collection_id,
      rows: [
        {
          pricingKind: "per_kg",
          weightFrom: 0.5,
          weightTill: 30,
          priceAmt: 100,
          destCode: "US",
          destCodeType: "country_alpha_2",
        },
      ],
    });
    expect(draft).toHaveLength(1);

    // 5. Empty publish is rejected after clearing draft — prove EMPTY_DRAFT first
    await replaceRateCardRows({
      tenantId: TENANT,
      collectionId: collection.collection_id,
      rows: [],
    });
    await expect(
      publishRateCardCollection({
        tenantId: TENANT,
        collectionId: collection.collection_id,
      }),
    ).rejects.toMatchObject({ code: "EMPTY_DRAFT" });

    await replaceRateCardRows({
      tenantId: TENANT,
      collectionId: collection.collection_id,
      rows: [
        {
          pricingKind: "per_kg",
          weightFrom: 0.5,
          weightTill: 30,
          priceAmt: 100,
          destCode: "US",
          destCodeType: "country_alpha_2",
        },
      ],
    });

    // 6. Publish revision 1
    const published = await publishRateCardCollection({
      tenantId: TENANT,
      collectionId: collection.collection_id,
      publishedBy: "e2e",
    });
    expect(published.revision.revision_id).toMatch(/^rccr_/);
    expect(published.rates[0]?.rate_id).toMatch(/^rate_/);
    expect(published.collection.active_revision_id).toBe(
      published.revision.revision_id,
    );

    const revisions = await listRateCardRevisions(
      TENANT,
      collection.collection_id,
    );
    expect(revisions).toHaveLength(1);

    const activeRows = await listRateCardRows(
      TENANT,
      collection.collection_id,
      { source: "active" },
    );
    expect(activeRows).toHaveLength(1);

    // 7. Assign to customer
    await assignRateCardGroup({
      tenantId: TENANT,
      sourceType: "customer",
      sourceId: "cust_e2e",
      groupId: group.group_id,
    });

    // 8. Quote uses active revision
    const quote1 = await quoteFromRateCards({
      tenantId: TENANT,
      sourceType: "customer",
      sourceId: "cust_e2e",
      billableWeight: 2,
      destCountryCode: "US",
    });
    expect(quote1.rateSource).toBe("active");
    expect(quote1.price.amount).toBe(200);
    expect(quote1.row.pricing_kind).toBe("per_kg");
    expect(quote1.revisionId).toBe(published.revision.revision_id);

    // 9. Customer with empty assignment set does not fall back to public
    //    (collection is not public; unassigned stranger gets 404)
    await expect(
      quoteFromRateCards({
        tenantId: TENANT,
        sourceType: "customer",
        sourceId: "cust_stranger",
        billableWeight: 2,
        destCountryCode: "US",
      }),
    ).rejects.toMatchObject({ code: "RATE_CARD_NOT_FOUND" });

    // 10. Edit draft, publish revision 2; quote follows new active
    await replaceRateCardRows({
      tenantId: TENANT,
      collectionId: collection.collection_id,
      rows: [
        {
          pricingKind: "per_kg",
          weightFrom: 0.5,
          weightTill: 30,
          priceAmt: 110,
          destCode: "US",
          destCodeType: "country_alpha_2",
        },
      ],
    });
    const published2 = await publishRateCardCollection({
      tenantId: TENANT,
      collectionId: collection.collection_id,
      publishedBy: "e2e",
    });
    expect(published2.revision.supersedes_revision_id).toBe(
      published.revision.revision_id,
    );

    const quote2 = await quoteFromRateCards({
      tenantId: TENANT,
      sourceType: "customer",
      sourceId: "cust_e2e",
      billableWeight: 2,
      destCountryCode: "US",
    });
    expect(quote2.price.amount).toBe(220);
    expect(quote2.revisionId).toBe(published2.revision.revision_id);

    // 11. Events recorded
    const events = await listDomainEvents(TENANT, collection.collection_id);
    expect(events.length).toBeGreaterThanOrEqual(2);
    expect(events[0]?.type).toBe("rate_card_collection.published");

    // 12. Unassign then quote fails
    await unassignRateCardGroup({
      tenantId: TENANT,
      sourceType: "customer",
      sourceId: "cust_e2e",
      groupId: group.group_id,
    });
    await expect(
      quoteFromRateCards({
        tenantId: TENANT,
        sourceType: "customer",
        sourceId: "cust_e2e",
        billableWeight: 2,
        destCountryCode: "US",
      }),
    ).rejects.toMatchObject({ code: "RATE_CARD_NOT_FOUND" });

    // 13. Unknown origin on collection upsert
    await expect(
      upsertRateCardCollection({
        tenantId: TENANT,
        collectionId: "rcc_bad",
        originId: "missing",
        name: "bad",
        vendor: "dhl",
        vendorService: "N",
      }),
    ).rejects.toMatchObject({ code: "UNKNOWN_ORIGIN" });

    const listed = await listRateCardCollections(TENANT, origin.origin_id);
    expect(listed.map((c) => c.collection_id)).toContain("rcc_e2e_dhl");
  });
});
