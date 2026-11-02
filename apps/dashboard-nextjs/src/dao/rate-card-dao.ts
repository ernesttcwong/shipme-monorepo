import type {
  RateCardAssignmentRow,
  RateCardCollectionRow,
  RateCardGroupAssignmentRow,
  RateCardGroupMemberRow,
  RateCardGroupRow,
  RateCardRowRecord,
  ShippingOriginRow,
} from "@/dao/models/rate-card";
import type { Database } from "@/integration/supabase/database.types";
import { AppError } from "@/utils/common/app-error";
import type { SupabaseClient } from "@supabase/supabase-js";

type Client = SupabaseClient<Database>;

function fail(code: string, message: string, error: unknown): never {
  console.error(error);
  throw new AppError(500, code, message);
}

export const rateCardDao = {
  async listOrigins(client: Client, tenantId: string) {
    const { data, error } = await client
      .from("shipping_origins")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("name");
    if (error) fail("ORIGIN_LIST_FAILED", "Unable to list shipping origins.", error);
    return data as ShippingOriginRow[];
  },

  async findOrigin(client: Client, tenantId: string, originId: string) {
    const { data, error } = await client
      .from("shipping_origins")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("origin_id", originId)
      .maybeSingle();
    if (error) fail("ORIGIN_READ_FAILED", "Unable to load the shipping origin.", error);
    return data as ShippingOriginRow | null;
  },

  async findDefaultOrigin(client: Client, tenantId: string) {
    const { data, error } = await client
      .from("shipping_origins")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("is_default", true)
      .maybeSingle();
    if (error) fail("ORIGIN_READ_FAILED", "Unable to load the default shipping origin.", error);
    return data as ShippingOriginRow | null;
  },

  async upsertOrigin(
    client: Client,
    input: {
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
    },
  ) {
    if (input.isDefault) {
      const { error: clearError } = await client
        .from("shipping_origins")
        .update({ is_default: false, updated_at: new Date().toISOString() })
        .eq("tenant_id", input.tenantId)
        .eq("is_default", true);
      if (clearError) {
        fail("ORIGIN_WRITE_FAILED", "Unable to clear the previous default origin.", clearError);
      }
    }

    const { data, error } = await client
      .from("shipping_origins")
      .upsert(
        {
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
          updated_at: new Date().toISOString(),
        },
        { onConflict: "tenant_id,origin_id" },
      )
      .select("*")
      .single();
    if (error) fail("ORIGIN_WRITE_FAILED", "Unable to save the shipping origin.", error);
    return data as ShippingOriginRow;
  },

  async listGroups(client: Client, tenantId: string) {
    const { data, error } = await client
      .from("rate_card_groups")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("name");
    if (error) fail("RATE_CARD_GROUP_LIST_FAILED", "Unable to list rate card groups.", error);
    return data as RateCardGroupRow[];
  },

  async upsertGroup(
    client: Client,
    input: {
      tenantId: string;
      groupId: string;
      name: string;
      isPublic?: boolean;
      isDraft?: boolean;
      collectionType?: "freight" | "total";
    },
  ) {
    const { data, error } = await client
      .from("rate_card_groups")
      .upsert(
        {
          tenant_id: input.tenantId,
          group_id: input.groupId,
          name: input.name,
          is_public: input.isPublic ?? false,
          is_draft: input.isDraft ?? false,
          collection_type: input.collectionType ?? "freight",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "tenant_id,group_id" },
      )
      .select("*")
      .single();
    if (error) fail("RATE_CARD_GROUP_WRITE_FAILED", "Unable to save the rate card group.", error);
    return data as RateCardGroupRow;
  },

  async listCollections(client: Client, tenantId: string, originId?: string) {
    let query = client
      .from("rate_card_collections")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("name");
    if (originId) query = query.eq("origin_id", originId);
    const { data, error } = await query;
    if (error) {
      fail("RATE_CARD_COLLECTION_LIST_FAILED", "Unable to list rate card collections.", error);
    }
    return data as RateCardCollectionRow[];
  },

  async upsertCollection(
    client: Client,
    input: {
      tenantId: string;
      collectionId: string;
      originId: string;
      name: string;
      vendor: string;
      vendorService: string;
      collectionType?: "freight" | "total";
      packageType?: string | null;
      isPublic?: boolean;
    },
  ) {
    const { data, error } = await client
      .from("rate_card_collections")
      .upsert(
        {
          tenant_id: input.tenantId,
          collection_id: input.collectionId,
          origin_id: input.originId,
          name: input.name,
          vendor: input.vendor,
          vendor_service: input.vendorService,
          collection_type: input.collectionType ?? "freight",
          package_type: input.packageType ?? null,
          is_public: input.isPublic ?? false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "tenant_id,collection_id" },
      )
      .select("*")
      .single();
    if (error) {
      fail("RATE_CARD_COLLECTION_WRITE_FAILED", "Unable to save the rate card collection.", error);
    }
    return data as RateCardCollectionRow;
  },

  async linkCollectionToGroup(
    client: Client,
    input: {
      tenantId: string;
      groupId: string;
      collectionId: string;
      membership?: "owned" | "linked";
    },
  ) {
    const { data, error } = await client
      .from("rate_card_group_members")
      .upsert(
        {
          tenant_id: input.tenantId,
          group_id: input.groupId,
          collection_id: input.collectionId,
          membership: input.membership ?? "owned",
        },
        { onConflict: "tenant_id,group_id,collection_id" },
      )
      .select("*")
      .single();
    if (error) fail("RATE_CARD_MEMBER_WRITE_FAILED", "Unable to link the collection.", error);
    return data as RateCardGroupMemberRow;
  },

  async listMembers(client: Client, tenantId: string, groupId: string) {
    const { data, error } = await client
      .from("rate_card_group_members")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("group_id", groupId);
    if (error) fail("RATE_CARD_MEMBER_LIST_FAILED", "Unable to list group members.", error);
    return data as RateCardGroupMemberRow[];
  },

  async listRows(client: Client, tenantId: string, collectionId: string) {
    const { data, error } = await client
      .from("rate_cards")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("collection_id", collectionId)
      .order("weight_from");
    if (error) fail("RATE_CARD_ROW_LIST_FAILED", "Unable to list rate card rows.", error);
    return data as RateCardRowRecord[];
  },

  async replaceRows(
    client: Client,
    tenantId: string,
    collectionId: string,
    rows: Omit<RateCardRowRecord, "id" | "created_at" | "updated_at" | "tenant_id">[],
  ) {
    const { error: deleteError } = await client
      .from("rate_cards")
      .delete()
      .eq("tenant_id", tenantId)
      .eq("collection_id", collectionId);
    if (deleteError) {
      fail("RATE_CARD_ROW_REPLACE_FAILED", "Unable to clear existing rate card rows.", deleteError);
    }
    if (rows.length === 0) return [] as RateCardRowRecord[];

    const now = new Date().toISOString();
    const { data, error } = await client
      .from("rate_cards")
      .insert(
        rows.map((row) => ({
          ...row,
          tenant_id: tenantId,
          collection_id: collectionId,
          created_at: now,
          updated_at: now,
        })),
      )
      .select("*");
    if (error) fail("RATE_CARD_ROW_REPLACE_FAILED", "Unable to save rate card rows.", error);
    return data as RateCardRowRecord[];
  },

  async assignGroup(
    client: Client,
    input: {
      tenantId: string;
      sourceType: string;
      sourceId: string;
      groupId: string;
      collectionIds: string[];
    },
  ) {
    const { error: groupError } = await client.from("rate_card_group_assignments").upsert(
      {
        tenant_id: input.tenantId,
        source_type: input.sourceType,
        source_id: input.sourceId,
        group_id: input.groupId,
      },
      { onConflict: "tenant_id,source_type,source_id,group_id" },
    );
    if (groupError) {
      fail("RATE_CARD_ASSIGN_FAILED", "Unable to assign the rate card group.", groupError);
    }

    if (input.collectionIds.length > 0) {
      const { error } = await client.from("rate_card_assignments").upsert(
        input.collectionIds.map((collectionId) => ({
          tenant_id: input.tenantId,
          source_type: input.sourceType,
          source_id: input.sourceId,
          rate_card_collection_id: collectionId,
        })),
        { onConflict: "tenant_id,source_type,source_id,rate_card_collection_id" },
      );
      if (error) fail("RATE_CARD_ASSIGN_FAILED", "Unable to assign rate card collections.", error);
    }
  },

  async unassignGroup(
    client: Client,
    input: {
      tenantId: string;
      sourceType: string;
      sourceId: string;
      groupId: string;
      collectionIds: string[];
    },
  ) {
    const { error: groupError } = await client
      .from("rate_card_group_assignments")
      .delete()
      .eq("tenant_id", input.tenantId)
      .eq("source_type", input.sourceType)
      .eq("source_id", input.sourceId)
      .eq("group_id", input.groupId);
    if (groupError) {
      fail("RATE_CARD_UNASSIGN_FAILED", "Unable to unassign the rate card group.", groupError);
    }

    if (input.collectionIds.length > 0) {
      const { error } = await client
        .from("rate_card_assignments")
        .delete()
        .eq("tenant_id", input.tenantId)
        .eq("source_type", input.sourceType)
        .eq("source_id", input.sourceId)
        .in("rate_card_collection_id", input.collectionIds);
      if (error) {
        fail("RATE_CARD_UNASSIGN_FAILED", "Unable to unassign rate card collections.", error);
      }
    }
  },

  async listAssignmentsForSource(
    client: Client,
    tenantId: string,
    sourceType: string,
    sourceId: string,
  ) {
    const { data, error } = await client
      .from("rate_card_assignments")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("source_type", sourceType)
      .eq("source_id", sourceId);
    if (error) fail("RATE_CARD_ASSIGN_LIST_FAILED", "Unable to list rate card assignments.", error);
    return data as RateCardAssignmentRow[];
  },

  async listGroupAssignmentsForSource(
    client: Client,
    tenantId: string,
    sourceType: string,
    sourceId: string,
  ) {
    const { data, error } = await client
      .from("rate_card_group_assignments")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("source_type", sourceType)
      .eq("source_id", sourceId);
    if (error) {
      fail("RATE_CARD_GROUP_ASSIGN_LIST_FAILED", "Unable to list group assignments.", error);
    }
    return data as RateCardGroupAssignmentRow[];
  },
};
