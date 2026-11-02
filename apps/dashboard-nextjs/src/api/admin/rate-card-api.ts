import { asArray, asNumber, asRecord, asString } from "@/integration/carrier-http";
import {
  assignRateCardGroup,
  listDomainEvents,
  listRateCardCollections,
  listRateCardGroupMembers,
  listRateCardGroups,
  listRateCardRevisions,
  listRateCardRows,
  listShippingOrigins,
  publishRateCardCollection,
  quoteFromRateCards,
  replaceRateCardRows,
  unassignRateCardGroup,
  upsertRateCardCollection,
  upsertRateCardGroup,
  upsertShippingOrigin,
} from "@/svc/rate-card-svc";
import type { DestCodeType, PricingKind } from "@/svc/rate-cards/types";
import { AppError, errorResponse } from "@/utils/common/app-error";

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID || "local";

export async function listShippingOriginsApi(request: Request) {
  try {
    const tenantId = requireTenantId(request);
    const origins = await listShippingOrigins(tenantId);
    return Response.json({ data: { origins } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function upsertShippingOriginApi(request: Request) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const originId = asString(body.originId);
    const name = asString(body.name);
    const countryCode = asString(body.countryCode);
    if (!originId || !name || !countryCode) {
      throw new AppError(
        400,
        "INVALID_REQUEST",
        "originId, name, and countryCode are required.",
      );
    }
    const origin = await upsertShippingOrigin({
      tenantId,
      originId,
      name,
      countryCode,
      postalCode: asString(body.postalCode),
      city: asString(body.city),
      stateCode: asString(body.stateCode) ?? null,
      line1: asString(body.line1),
      line2: asString(body.line2) ?? null,
      isDefault: body.isDefault === true,
    });
    return Response.json({ data: { origin } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function listRateCardGroupsApi(request: Request) {
  try {
    const tenantId = requireTenantId(request);
    const groups = await listRateCardGroups(tenantId);
    return Response.json({ data: { groups } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function upsertRateCardGroupApi(request: Request) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const groupId = asString(body.groupId);
    const name = asString(body.name);
    if (!groupId || !name) {
      throw new AppError(400, "INVALID_REQUEST", "groupId and name are required.");
    }
    const group = await upsertRateCardGroup({
      tenantId,
      groupId,
      name,
      isPublic: body.isPublic === true,
      isDraft: body.isDraft === true,
      collectionType: body.collectionType === "total" ? "total" : "freight",
    });
    return Response.json({ data: { group } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function listRateCardGroupMembersApi(
  request: Request,
  groupId: string,
) {
  try {
    const tenantId = requireTenantId(request);
    const members = await listRateCardGroupMembers(tenantId, groupId);
    return Response.json({ data: { members } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function listRateCardCollectionsApi(request: Request) {
  try {
    const url = new URL(request.url);
    const tenantId = requireTenantId(request);
    const originId = url.searchParams.get("originId") ?? undefined;
    const collections = await listRateCardCollections(tenantId, originId);
    return Response.json({ data: { collections } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function upsertRateCardCollectionApi(request: Request) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const collectionId = asString(body.collectionId);
    const originId = asString(body.originId);
    const name = asString(body.name);
    const vendor = asString(body.vendor);
    const vendorService = asString(body.vendorService);
    if (!collectionId || !originId || !name || !vendor || !vendorService) {
      throw new AppError(
        400,
        "INVALID_REQUEST",
        "collectionId, originId, name, vendor, and vendorService are required.",
      );
    }
    const collection = await upsertRateCardCollection({
      tenantId,
      collectionId,
      originId,
      name,
      vendor,
      vendorService,
      collectionType: body.collectionType === "total" ? "total" : "freight",
      packageType: asString(body.packageType) ?? null,
      isPublic: body.isPublic === true,
      groupId: asString(body.groupId),
    });
    return Response.json({ data: { collection } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function listRateCardRowsApi(
  request: Request,
  collectionId: string,
) {
  try {
    const url = new URL(request.url);
    const tenantId = requireTenantId(request);
    const revisionId = url.searchParams.get("revisionId") ?? undefined;
    const sourceParam = url.searchParams.get("source");
    const source =
      sourceParam === "active" || sourceParam === "draft"
        ? sourceParam
        : "draft";
    const rows = await listRateCardRows(tenantId, collectionId, {
      revisionId,
      source: revisionId ? undefined : source,
    });
    return Response.json({ data: { rows, source: revisionId ? "revision" : source } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function replaceRateCardRowsApi(
  request: Request,
  collectionId: string,
) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const rows = asArray(body.rows).map((item, index) => {
      const row = asRecord(item);
      const pricingKind = asString(row.pricingKind) as PricingKind | undefined;
      const weightFrom = asNumber(row.weightFrom);
      const destCode = asString(row.destCode);
      const destCodeType = asString(row.destCodeType) as DestCodeType | undefined;
      if (
        !pricingKind ||
        !["fixed", "per_kg", "markup"].includes(pricingKind) ||
        weightFrom == null ||
        !destCode ||
        !destCodeType
      ) {
        throw new AppError(
          400,
          "INVALID_REQUEST",
          `rows[${index}] needs pricingKind, weightFrom, destCode, and destCodeType.`,
        );
      }
      return {
        pricingKind,
        weightFrom,
        weightTill: row.weightTill == null ? null : asNumber(row.weightTill),
        priceAmt: row.priceAmt == null ? null : asNumber(row.priceAmt),
        priceCcy: asString(row.priceCcy),
        weightUnit: asString(row.weightUnit),
        markup: row.markup == null ? null : asNumber(row.markup),
        destCode,
        destCodeType,
        vendor: asString(row.vendor) ?? null,
        vendorService: asString(row.vendorService) ?? null,
      };
    });
    const saved = await replaceRateCardRows({ tenantId, collectionId, rows });
    return Response.json({ data: { rows: saved } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function listRateCardRevisionsApi(
  request: Request,
  collectionId: string,
) {
  try {
    const tenantId = requireTenantId(request);
    const revisions = await listRateCardRevisions(tenantId, collectionId);
    return Response.json({ data: { revisions } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function publishRateCardCollectionApi(
  request: Request,
  collectionId: string,
) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const result = await publishRateCardCollection({
      tenantId,
      collectionId,
      publishedBy: asString(body.publishedBy) ?? null,
    });
    return Response.json({ data: result });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function assignRateCardGroupApi(request: Request) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const sourceType = asString(body.sourceType) ?? "customer";
    const sourceId = asString(body.sourceId);
    const groupId = asString(body.groupId);
    if (!sourceId || !groupId) {
      throw new AppError(400, "INVALID_REQUEST", "sourceId and groupId are required.");
    }
    const result = await assignRateCardGroup({
      tenantId,
      sourceType,
      sourceId,
      groupId,
    });
    return Response.json({ data: result });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function unassignRateCardGroupApi(request: Request) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const sourceType = asString(body.sourceType) ?? "customer";
    const sourceId = asString(body.sourceId);
    const groupId = asString(body.groupId);
    if (!sourceId || !groupId) {
      throw new AppError(400, "INVALID_REQUEST", "sourceId and groupId are required.");
    }
    await unassignRateCardGroup({ tenantId, sourceType, sourceId, groupId });
    return Response.json({ data: { ok: true } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function listDomainEventsApi(request: Request) {
  try {
    const url = new URL(request.url);
    const tenantId = requireTenantId(request);
    const resourceId = url.searchParams.get("resourceId") ?? undefined;
    const events = await listDomainEvents(tenantId, resourceId);
    return Response.json({ data: { events } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function quoteRateCardApi(request: Request) {
  try {
    const body = asRecord(await readJson(request));
    const tenantId = requireTenantId(request, body);
    const sourceType = asString(body.sourceType) ?? "customer";
    const sourceId = asString(body.sourceId);
    const billableWeight = asNumber(body.billableWeight);
    const destCountryCode =
      asString(body.destCountryCode) ?? asString(body.countryCode);
    if (!sourceId || billableWeight == null || !destCountryCode) {
      throw new AppError(
        400,
        "INVALID_REQUEST",
        "sourceId, billableWeight, and destCountryCode are required.",
      );
    }

    const credentialQuotes = asArray(body.credentialQuotes)
      .map((item) => {
        const row = asRecord(item);
        const amount = asNumber(row.amount);
        const currency = asString(row.currency);
        if (amount == null || !currency) return null;
        return { amount, currency };
      })
      .filter((item): item is { amount: number; currency: string } => item != null);

    const shipToBody = asRecord(body.shipTo);
    const shipTo =
      asString(shipToBody.name) && asString(shipToBody.line1)
        ? {
            name: asString(shipToBody.name)!,
            line1: asString(shipToBody.line1)!,
            line2: asString(shipToBody.line2),
            city: asString(shipToBody.city) ?? destCountryCode,
            postalCode: asString(shipToBody.postalCode) ?? "",
            countryCode: asString(shipToBody.countryCode) ?? destCountryCode,
            stateCode: asString(shipToBody.stateCode),
            company: asString(shipToBody.company),
            phone: asString(shipToBody.phone),
            email: asString(shipToBody.email),
            residential: shipToBody.residential === true,
          }
        : undefined;

    const result = await quoteFromRateCards({
      tenantId,
      sourceType,
      sourceId,
      billableWeight,
      destCountryCode,
      zoneCode: asString(body.zoneCode),
      originId: asString(body.originId),
      vendor: asString(body.vendor),
      vendorService: asString(body.vendorService),
      packageType:
        body.packageType === null ? null : asString(body.packageType),
      credentialQuotes:
        credentialQuotes.length > 0 ? credentialQuotes : undefined,
      shipTo,
    });
    return Response.json({ data: result });
  } catch (error) {
    return errorResponse(error);
  }
}

function requireTenantId(request: Request, body?: Record<string, unknown>) {
  const fromQuery = new URL(request.url).searchParams.get("tenantId");
  const fromBody = body ? asString(body.tenantId) : undefined;
  const fromHeader = request.headers.get("x-tenant-id");
  return fromBody || fromQuery || fromHeader || DEFAULT_TENANT_ID;
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError(400, "INVALID_REQUEST", "Request body must be JSON.");
  }
}
