import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { AppError } from "@/utils/common/app-error";
import { mintId } from "@/utils/common/ids";
import type {
  DraftRateRow,
  DomainEventRow,
  PublishedRateRow,
  RateCardAssignmentRow,
  RateCardCollectionRow,
  RateCardGroupAssignmentRow,
  RateCardGroupMemberRow,
  RateCardGroupRow,
  RateCardRevisionRow,
  RateCardStoreSnapshot,
  ShippingOriginRow,
} from "./types";

function dataFilePath() {
  return (
    process.env.RATE_CARD_DATA_FILE ||
    path.join(process.cwd(), ".data", "rate-cards.json")
  );
}

function now() {
  return new Date().toISOString();
}

function shouldSeed() {
  return process.env.RATE_CARD_NO_SEED !== "1";
}

function emptySnapshot(): RateCardStoreSnapshot {
  return {
    origins: [],
    groups: [],
    collections: [],
    members: [],
    draftRates: [],
    revisions: [],
    publishedRates: [],
    assignments: [],
    groupAssignments: [],
    events: [],
  };
}

function seed(snapshot: RateCardStoreSnapshot): RateCardStoreSnapshot {
  if (snapshot.origins.length > 0) return snapshot;
  const ts = now();
  const tenant = "local";
  snapshot.origins.push({
    id: mintId("uuid_"),
    tenant_id: tenant,
    origin_id: "org_hk_wh",
    name: "Hong Kong warehouse",
    country_code: "HK",
    postal_code: "999077",
    city: "Hong Kong",
    state_code: null,
    line1: "1 Harbour Road",
    line2: null,
    is_default: true,
    created_at: ts,
    updated_at: ts,
  });
  snapshot.groups.push({
    id: mintId("uuid_"),
    tenant_id: tenant,
    group_id: "grp_default",
    name: "Default export",
    is_public: true,
    is_draft: false,
    collection_type: "freight",
    created_at: ts,
    updated_at: ts,
  });
  snapshot.collections.push({
    id: mintId("uuid_"),
    tenant_id: tenant,
    collection_id: "rcc_dhl_express",
    origin_id: "org_hk_wh",
    name: "DHL Express Worldwide",
    vendor: "dhl",
    vendor_service: "N",
    collection_type: "freight",
    package_type: null,
    is_public: true,
    active_revision_id: null,
    created_at: ts,
    updated_at: ts,
  });
  snapshot.members.push({
    id: mintId("uuid_"),
    tenant_id: tenant,
    group_id: "grp_default",
    collection_id: "rcc_dhl_express",
    membership: "owned",
    created_at: ts,
  });
  snapshot.draftRates.push(
    {
      id: mintId("uuid_"),
      tenant_id: tenant,
      collection_id: "rcc_dhl_express",
      pricing_kind: "per_kg",
      weight_from: 0.5,
      weight_till: 20,
      price_amt: 86,
      price_ccy: "HKD",
      weight_unit: "KG",
      markup: null,
      dest_code: "US",
      dest_code_type: "country_alpha_2",
      vendor: "dhl",
      vendor_service: "N",
      created_at: ts,
      updated_at: ts,
    },
    {
      id: mintId("uuid_"),
      tenant_id: tenant,
      collection_id: "rcc_dhl_express",
      pricing_kind: "fixed",
      weight_from: 0.5,
      weight_till: 0.5,
      price_amt: 120,
      price_ccy: "HKD",
      weight_unit: "KG",
      markup: null,
      dest_code: "JP",
      dest_code_type: "country_alpha_2",
      vendor: "dhl",
      vendor_service: "N",
      created_at: ts,
      updated_at: ts,
    },
  );
  return snapshot;
}

let cache: RateCardStoreSnapshot | null = null;
let writeChain: Promise<void> = Promise.resolve();

async function load(): Promise<RateCardStoreSnapshot> {
  if (cache) return cache;
  const file = dataFilePath();
  try {
    const raw = await readFile(file, "utf8");
    const parsed = { ...emptySnapshot(), ...JSON.parse(raw) } as RateCardStoreSnapshot;
    cache = shouldSeed() ? seed(parsed) : parsed;
  } catch {
    cache = shouldSeed() ? seed(emptySnapshot()) : emptySnapshot();
    await persist();
  }
  return cache!;
}

function persist() {
  const snapshot = cache;
  if (!snapshot) return writeChain;
  const file = dataFilePath();
  writeChain = writeChain.then(async () => {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(snapshot, null, 2), "utf8");
  });
  return writeChain;
}

/** Test helper: wipe in-memory cache and optional on-disk file. */
export async function resetRateCardMemoryStore(options?: {
  seedLocal?: boolean;
}) {
  await writeChain;
  cache = options?.seedLocal ? seed(emptySnapshot()) : emptySnapshot();
  await persist();
}

export const rateCardMemoryStore = {
  async listOrigins(tenantId: string) {
    const db = await load();
    return db.origins
      .filter((row) => row.tenant_id === tenantId)
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async findOrigin(tenantId: string, originId: string) {
    const db = await load();
    return (
      db.origins.find(
        (row) => row.tenant_id === tenantId && row.origin_id === originId,
      ) ?? null
    );
  },

  async findDefaultOrigin(tenantId: string) {
    const db = await load();
    return (
      db.origins.find(
        (row) => row.tenant_id === tenantId && row.is_default,
      ) ?? null
    );
  },

  async upsertOrigin(input: {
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
    const db = await load();
    const ts = now();
    if (input.isDefault) {
      for (const row of db.origins) {
        if (row.tenant_id === input.tenantId && row.is_default) {
          row.is_default = false;
          row.updated_at = ts;
        }
      }
    }
    const existing = db.origins.find(
      (row) =>
        row.tenant_id === input.tenantId && row.origin_id === input.originId,
    );
    if (existing) {
      existing.name = input.name;
      existing.country_code = input.countryCode;
      existing.postal_code = input.postalCode ?? "";
      existing.city = input.city ?? "";
      existing.state_code = input.stateCode ?? null;
      existing.line1 = input.line1 ?? "";
      existing.line2 = input.line2 ?? null;
      existing.is_default = input.isDefault ?? existing.is_default;
      existing.updated_at = ts;
      await persist();
      return existing;
    }
    const row: ShippingOriginRow = {
      id: mintId("uuid_"),
      tenant_id: input.tenantId,
      origin_id: input.originId,
      name: input.name,
      country_code: input.countryCode,
      postal_code: input.postalCode ?? "",
      city: input.city ?? "",
      state_code: input.stateCode ?? null,
      line1: input.line1 ?? "",
      line2: input.line2 ?? null,
      is_default: input.isDefault ?? false,
      created_at: ts,
      updated_at: ts,
    };
    db.origins.push(row);
    await persist();
    return row;
  },

  async listGroups(tenantId: string) {
    const db = await load();
    return db.groups
      .filter((row) => row.tenant_id === tenantId)
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async upsertGroup(input: {
    tenantId: string;
    groupId: string;
    name: string;
    isPublic?: boolean;
    isDraft?: boolean;
    collectionType?: "freight" | "total";
  }) {
    const db = await load();
    const ts = now();
    const existing = db.groups.find(
      (row) => row.tenant_id === input.tenantId && row.group_id === input.groupId,
    );
    if (existing) {
      existing.name = input.name;
      existing.is_public = input.isPublic ?? existing.is_public;
      existing.is_draft = input.isDraft ?? existing.is_draft;
      existing.collection_type = input.collectionType ?? existing.collection_type;
      existing.updated_at = ts;
      await persist();
      return existing;
    }
    const row: RateCardGroupRow = {
      id: mintId("uuid_"),
      tenant_id: input.tenantId,
      group_id: input.groupId,
      name: input.name,
      is_public: input.isPublic ?? false,
      is_draft: input.isDraft ?? false,
      collection_type: input.collectionType ?? "freight",
      created_at: ts,
      updated_at: ts,
    };
    db.groups.push(row);
    await persist();
    return row;
  },

  async listCollections(tenantId: string, originId?: string) {
    const db = await load();
    return db.collections
      .filter(
        (row) =>
          row.tenant_id === tenantId &&
          (!originId || row.origin_id === originId),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async findCollection(tenantId: string, collectionId: string) {
    const db = await load();
    return (
      db.collections.find(
        (row) =>
          row.tenant_id === tenantId && row.collection_id === collectionId,
      ) ?? null
    );
  },

  async upsertCollection(input: {
    tenantId: string;
    collectionId: string;
    originId: string;
    name: string;
    vendor: string;
    vendorService: string;
    collectionType?: "freight" | "total";
    packageType?: string | null;
    isPublic?: boolean;
  }) {
    const db = await load();
    const ts = now();
    const existing = db.collections.find(
      (row) =>
        row.tenant_id === input.tenantId &&
        row.collection_id === input.collectionId,
    );
    if (existing) {
      existing.origin_id = input.originId;
      existing.name = input.name;
      existing.vendor = input.vendor;
      existing.vendor_service = input.vendorService;
      existing.collection_type =
        input.collectionType ?? existing.collection_type;
      existing.package_type =
        input.packageType === undefined
          ? existing.package_type
          : input.packageType;
      existing.is_public = input.isPublic ?? existing.is_public;
      existing.updated_at = ts;
      await persist();
      return existing;
    }
    const row: RateCardCollectionRow = {
      id: mintId("uuid_"),
      tenant_id: input.tenantId,
      collection_id: input.collectionId,
      origin_id: input.originId,
      name: input.name,
      vendor: input.vendor,
      vendor_service: input.vendorService,
      collection_type: input.collectionType ?? "freight",
      package_type: input.packageType ?? null,
      is_public: input.isPublic ?? false,
      active_revision_id: null,
      created_at: ts,
      updated_at: ts,
    };
    db.collections.push(row);
    await persist();
    return row;
  },

  async linkCollectionToGroup(input: {
    tenantId: string;
    groupId: string;
    collectionId: string;
    membership?: "owned" | "linked";
  }) {
    const db = await load();
    const existing = db.members.find(
      (row) =>
        row.tenant_id === input.tenantId &&
        row.group_id === input.groupId &&
        row.collection_id === input.collectionId,
    );
    if (existing) {
      existing.membership = input.membership ?? existing.membership;
      await persist();
      return existing;
    }
    const row: RateCardGroupMemberRow = {
      id: mintId("uuid_"),
      tenant_id: input.tenantId,
      group_id: input.groupId,
      collection_id: input.collectionId,
      membership: input.membership ?? "owned",
      created_at: now(),
    };
    db.members.push(row);
    await persist();
    return row;
  },

  async listMembers(tenantId: string, groupId: string) {
    const db = await load();
    return db.members.filter(
      (row) => row.tenant_id === tenantId && row.group_id === groupId,
    );
  },

  async listDraftRates(tenantId: string, collectionId: string) {
    const db = await load();
    return db.draftRates
      .filter(
        (row) =>
          row.tenant_id === tenantId && row.collection_id === collectionId,
      )
      .sort((a, b) => a.weight_from - b.weight_from);
  },

  async listPublishedRates(
    tenantId: string,
    collectionId: string,
    revisionId: string,
  ) {
    const db = await load();
    return db.publishedRates
      .filter(
        (row) =>
          row.tenant_id === tenantId &&
          row.collection_id === collectionId &&
          row.revision_id === revisionId,
      )
      .sort((a, b) => a.weight_from - b.weight_from);
  },

  async replaceDraftRates(
    tenantId: string,
    collectionId: string,
    rows: Omit<
      DraftRateRow,
      "id" | "created_at" | "updated_at" | "tenant_id"
    >[],
  ) {
    const db = await load();
    const ts = now();
    db.draftRates = db.draftRates.filter(
      (row) =>
        !(row.tenant_id === tenantId && row.collection_id === collectionId),
    );
    const inserted: DraftRateRow[] = rows.map((row) => ({
      ...row,
      id: mintId("uuid_"),
      tenant_id: tenantId,
      collection_id: collectionId,
      created_at: ts,
      updated_at: ts,
    }));
    db.draftRates.push(...inserted);
    const collection = db.collections.find(
      (row) =>
        row.tenant_id === tenantId && row.collection_id === collectionId,
    );
    if (collection) collection.updated_at = ts;
    await persist();
    return inserted;
  },

  async listRevisions(tenantId: string, collectionId: string) {
    const db = await load();
    return db.revisions
      .filter(
        (row) =>
          row.tenant_id === tenantId && row.collection_id === collectionId,
      )
      .sort((a, b) => b.published_at.localeCompare(a.published_at));
  },

  async publishCollection(input: {
    tenantId: string;
    collectionId: string;
    publishedBy?: string | null;
  }) {
    const db = await load();
    const collection = db.collections.find(
      (row) =>
        row.tenant_id === input.tenantId &&
        row.collection_id === input.collectionId,
    );
    if (!collection) {
      throw new AppError(404, "COLLECTION_NOT_FOUND", "Unknown collection.");
    }
    const drafts = db.draftRates.filter(
      (row) =>
        row.tenant_id === input.tenantId &&
        row.collection_id === input.collectionId,
    );
    if (drafts.length === 0) {
      throw new AppError(
        400,
        "EMPTY_DRAFT",
        "Publish needs at least one draft rate.",
      );
    }
    const ts = now();
    const revisionId = mintId("rccr_");
    const revision: RateCardRevisionRow = {
      id: mintId("uuid_"),
      tenant_id: input.tenantId,
      collection_id: input.collectionId,
      revision_id: revisionId,
      published_at: ts,
      published_by: input.publishedBy ?? null,
      supersedes_revision_id: collection.active_revision_id ?? null,
      rate_count: drafts.length,
    };
    const published: PublishedRateRow[] = drafts.map((draft) => ({
      ...draft,
      id: mintId("uuid_"),
      rate_id: mintId("rate_"),
      revision_id: revisionId,
      created_at: ts,
      updated_at: ts,
    }));
    db.revisions.push(revision);
    db.publishedRates.push(...published);
    collection.active_revision_id = revisionId;
    collection.updated_at = ts;
    const event: DomainEventRow = {
      id: mintId("evt_"),
      tenant_id: input.tenantId,
      type: "rate_card_collection.published",
      resource_type: "rate_card_collection",
      resource_id: input.collectionId,
      data: { revisionId, rateCount: published.length },
      created_at: ts,
      idempotency_key: null,
    };
    db.events.push(event);
    await persist();
    return { collection, revision, rates: published, event };
  },

  async assignGroup(input: {
    tenantId: string;
    sourceType: string;
    sourceId: string;
    groupId: string;
    collectionIds: string[];
  }) {
    const db = await load();
    const ts = now();
    const existingGroup = db.groupAssignments.find(
      (row) =>
        row.tenant_id === input.tenantId &&
        row.source_type === input.sourceType &&
        row.source_id === input.sourceId &&
        row.group_id === input.groupId,
    );
    if (!existingGroup) {
      db.groupAssignments.push({
        id: mintId("uuid_"),
        tenant_id: input.tenantId,
        source_type: input.sourceType,
        source_id: input.sourceId,
        group_id: input.groupId,
        created_at: ts,
      });
    }
    for (const collectionId of input.collectionIds) {
      const exists = db.assignments.find(
        (row) =>
          row.tenant_id === input.tenantId &&
          row.source_type === input.sourceType &&
          row.source_id === input.sourceId &&
          row.rate_card_collection_id === collectionId,
      );
      if (!exists) {
        db.assignments.push({
          id: mintId("uuid_"),
          tenant_id: input.tenantId,
          source_type: input.sourceType,
          source_id: input.sourceId,
          rate_card_collection_id: collectionId,
          created_at: ts,
        });
      }
    }
    await persist();
  },

  async unassignGroup(input: {
    tenantId: string;
    sourceType: string;
    sourceId: string;
    groupId: string;
    collectionIds: string[];
  }) {
    const db = await load();
    db.groupAssignments = db.groupAssignments.filter(
      (row) =>
        !(
          row.tenant_id === input.tenantId &&
          row.source_type === input.sourceType &&
          row.source_id === input.sourceId &&
          row.group_id === input.groupId
        ),
    );
    const remove = new Set(input.collectionIds);
    db.assignments = db.assignments.filter(
      (row) =>
        !(
          row.tenant_id === input.tenantId &&
          row.source_type === input.sourceType &&
          row.source_id === input.sourceId &&
          remove.has(row.rate_card_collection_id)
        ),
    );
    await persist();
  },

  async listAssignmentsForSource(
    tenantId: string,
    sourceType: string,
    sourceId: string,
  ) {
    const db = await load();
    return db.assignments.filter(
      (row) =>
        row.tenant_id === tenantId &&
        row.source_type === sourceType &&
        row.source_id === sourceId,
    );
  },

  async listGroupAssignmentsForSource(
    tenantId: string,
    sourceType: string,
    sourceId: string,
  ) {
    const db = await load();
    return db.groupAssignments.filter(
      (row) =>
        row.tenant_id === tenantId &&
        row.source_type === sourceType &&
        row.source_id === sourceId,
    );
  },

  async listEvents(tenantId: string, resourceId?: string) {
    const db = await load();
    return db.events
      .filter(
        (row) =>
          row.tenant_id === tenantId &&
          (!resourceId || row.resource_id === resourceId),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
};

export type RateCardMemoryStore = typeof rateCardMemoryStore;
