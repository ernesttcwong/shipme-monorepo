import { rateCardDao } from "@/dao/rate-card-dao";
import type { RateCardRowRecord } from "@/dao/models/rate-card";
import { createServerSupabaseClient } from "@/integration/supabase/server";
import { AppError } from "@/utils/common/app-error";
import { getCarrier, isCarrierId } from "./carriers/carrier";
import { credentialFromEnv, credentialStatus } from "./carriers/credentials";
import type { Address, RateRequest } from "./carriers/types";
import { matchRateCardRow, priceMatchedRow } from "./rate-cards/pricing";
import type {
  DestCodeType,
  MoneyQuote,
  PricingKind,
  RateCardRow,
} from "./rate-cards/types";

function toDomainRow(row: RateCardRowRecord): RateCardRow {
  return {
    id: row.id,
    collectionId: row.collection_id,
    pricingKind: row.pricing_kind,
    weightFrom: row.weight_from,
    weightTill: row.weight_till,
    priceAmt: row.price_amt,
    priceCcy: row.price_ccy,
    weightUnit: row.weight_unit,
    markup: row.markup,
    destCode: row.dest_code,
    destCodeType: row.dest_code_type,
    vendor: row.vendor ?? undefined,
    vendorService: row.vendor_service ?? undefined,
  };
}

export async function listShippingOrigins(tenantId: string) {
  const client = await createServerSupabaseClient();
  return rateCardDao.listOrigins(client, tenantId);
}

export async function upsertShippingOrigin(input: {
  tenantId: string;
  originId: string;
  name: string;
  countryCode: string;
  postalCode?: string;
  city?: string;
  stateCode?: string | null;
  line1?: string;
  line2?: string | null;
  isDefault?: boolean;
}) {
  const client = await createServerSupabaseClient();
  return rateCardDao.upsertOrigin(client, input);
}

export async function listRateCardGroups(tenantId: string) {
  const client = await createServerSupabaseClient();
  return rateCardDao.listGroups(client, tenantId);
}

export async function upsertRateCardGroup(input: {
  tenantId: string;
  groupId: string;
  name: string;
  isPublic?: boolean;
  isDraft?: boolean;
  collectionType?: "freight" | "total";
}) {
  const client = await createServerSupabaseClient();
  return rateCardDao.upsertGroup(client, input);
}

export async function listRateCardCollections(tenantId: string, originId?: string) {
  const client = await createServerSupabaseClient();
  return rateCardDao.listCollections(client, tenantId, originId);
}

export async function upsertRateCardCollection(input: {
  tenantId: string;
  collectionId: string;
  originId: string;
  name: string;
  vendor: string;
  vendorService: string;
  collectionType?: "freight" | "total";
  packageType?: string | null;
  isPublic?: boolean;
  groupId?: string;
}) {
  const client = await createServerSupabaseClient();
  const origin = await rateCardDao.findOrigin(client, input.tenantId, input.originId);
  if (!origin) {
    throw new AppError(400, "UNKNOWN_ORIGIN", `Unknown origin: ${input.originId}`);
  }
  const collection = await rateCardDao.upsertCollection(client, input);
  if (input.groupId) {
    await rateCardDao.linkCollectionToGroup(client, {
      tenantId: input.tenantId,
      groupId: input.groupId,
      collectionId: input.collectionId,
      membership: "owned",
    });
  }
  return collection;
}

export async function listRateCardRows(tenantId: string, collectionId: string) {
  const client = await createServerSupabaseClient();
  return rateCardDao.listRows(client, tenantId, collectionId);
}

export async function replaceRateCardRows(input: {
  tenantId: string;
  collectionId: string;
  rows: Array<{
    pricingKind: PricingKind;
    weightFrom: number;
    weightTill?: number | null;
    priceAmt?: number | null;
    priceCcy?: string;
    weightUnit?: string;
    markup?: number | null;
    destCode: string;
    destCodeType: DestCodeType;
    vendor?: string | null;
    vendorService?: string | null;
  }>;
}) {
  const client = await createServerSupabaseClient();
  return rateCardDao.replaceRows(
    client,
    input.tenantId,
    input.collectionId,
    input.rows.map((row) => ({
      collection_id: input.collectionId,
      pricing_kind: row.pricingKind,
      weight_from: row.weightFrom,
      weight_till: row.weightTill ?? null,
      price_amt: row.priceAmt ?? null,
      price_ccy: row.priceCcy ?? "HKD",
      weight_unit: row.weightUnit ?? "KG",
      markup: row.markup ?? null,
      dest_code: row.destCode,
      dest_code_type: row.destCodeType,
      vendor: row.vendor ?? null,
      vendor_service: row.vendorService ?? null,
    })),
  );
}

export async function assignRateCardGroup(input: {
  tenantId: string;
  sourceType: string;
  sourceId: string;
  groupId: string;
}) {
  const client = await createServerSupabaseClient();
  const members = await rateCardDao.listMembers(
    client,
    input.tenantId,
    input.groupId,
  );
  await rateCardDao.assignGroup(client, {
    ...input,
    collectionIds: members.map((member) => member.collection_id),
  });
  return { collectionIds: members.map((member) => member.collection_id) };
}

export async function unassignRateCardGroup(input: {
  tenantId: string;
  sourceType: string;
  sourceId: string;
  groupId: string;
}) {
  const client = await createServerSupabaseClient();
  const members = await rateCardDao.listMembers(
    client,
    input.tenantId,
    input.groupId,
  );
  await rateCardDao.unassignGroup(client, {
    ...input,
    collectionIds: members.map((member) => member.collection_id),
  });
}

export async function quoteFromRateCards(input: {
  tenantId: string;
  sourceType: string;
  sourceId: string;
  billableWeight: number;
  destCountryCode: string;
  zoneCode?: string;
  originId?: string;
  vendor?: string;
  vendorService?: string;
  packageType?: string | null;
  credentialQuotes?: MoneyQuote[];
  shipTo?: Address;
}) {
  const client = await createServerSupabaseClient();
  const origin = input.originId
    ? await rateCardDao.findOrigin(client, input.tenantId, input.originId)
    : await rateCardDao.findDefaultOrigin(client, input.tenantId);
  if (!origin) {
    throw new AppError(
      400,
      "ORIGIN_REQUIRED",
      "A shipping origin is required (originId or a tenant default).",
    );
  }

  const assignments = await rateCardDao.listAssignmentsForSource(
    client,
    input.tenantId,
    input.sourceType,
    input.sourceId,
  );
  let collections = await rateCardDao.listCollections(
    client,
    input.tenantId,
    origin.origin_id,
  );

  if (assignments.length > 0) {
    const assigned = new Set(
      assignments.map((row) => row.rate_card_collection_id),
    );
    collections = collections.filter((collection) =>
      assigned.has(collection.collection_id),
    );
  } else {
    collections = collections.filter((collection) => collection.is_public);
  }

  if (input.vendor) {
    collections = collections.filter(
      (collection) => collection.vendor === input.vendor,
    );
  }
  if (input.vendorService) {
    collections = collections.filter(
      (collection) => collection.vendor_service === input.vendorService,
    );
  }
  if (input.packageType !== undefined) {
    collections = collections.filter(
      (collection) => collection.package_type === input.packageType,
    );
  }

  for (const collection of collections) {
    const rows = (
      await rateCardDao.listRows(client, input.tenantId, collection.collection_id)
    ).map(toDomainRow);
    const matched = matchRateCardRow(rows, {
      billableWeight: input.billableWeight,
      countryCode: input.destCountryCode,
      zoneCode: input.zoneCode,
    });
    if (!matched) continue;

    let credentialQuotes = input.credentialQuotes;
    if (matched.pricingKind === "markup" && !credentialQuotes) {
      credentialQuotes = await rateCredentialsForCollection({
        vendor: collection.vendor,
        vendorService: collection.vendor_service,
        origin,
        shipTo: input.shipTo,
        billableWeight: input.billableWeight,
      });
    }

    try {
      const price = priceMatchedRow({
        row: matched,
        billableWeight: input.billableWeight,
        credentialQuotes,
      });
      return {
        origin,
        collection,
        row: matched,
        price,
      };
    } catch (error) {
      if (matched.pricingKind === "markup") throw error;
      continue;
    }
  }

  throw new AppError(404, "RATE_CARD_NOT_FOUND", "No matching rate card row.");
}

async function rateCredentialsForCollection(params: {
  vendor: string;
  vendorService: string;
  origin: {
    country_code: string;
    postal_code: string;
    city: string;
    state_code: string | null;
    line1: string;
    line2: string | null;
    name: string;
  };
  shipTo?: Address;
  billableWeight: number;
}): Promise<MoneyQuote[]> {
  if (!params.shipTo) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "markup rows need shipTo or credentialQuotes.",
    );
  }
  if (!isCarrierId(params.vendor)) {
    throw new AppError(
      400,
      "UNSUPPORTED_VENDOR",
      `Cannot live-rate vendor ${params.vendor}.`,
    );
  }
  if (!credentialStatus(params.vendor).configured) {
    throw new AppError(
      503,
      "SERVICE_NOT_CONFIGURED",
      `No credentials configured for ${params.vendor}.`,
    );
  }

  const from: Address = {
    name: params.origin.name,
    line1: params.origin.line1 || "Origin",
    line2: params.origin.line2 ?? undefined,
    city: params.origin.city || params.origin.country_code,
    postalCode: params.origin.postal_code || "0000",
    countryCode: params.origin.country_code,
    stateCode: params.origin.state_code ?? undefined,
  };

  const rateRequest: RateRequest = {
    from,
    to: params.shipTo,
    parcels: [
      {
        weightKg: params.billableWeight,
        lengthCm: 20,
        widthCm: 15,
        heightCm: 10,
      },
    ],
    service: params.vendorService,
  };

  const carrier = getCarrier(params.vendor);
  const cred = credentialFromEnv(params.vendor);
  const quotes = await carrier.rate(rateRequest, cred);
  return quotes.map((quote) => quote.total);
}
