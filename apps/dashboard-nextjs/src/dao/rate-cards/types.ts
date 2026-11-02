import type {
  CollectionType,
  DestCodeType,
  PricingKind,
} from "@/svc/rate-cards/types";

export type ShippingOriginRow = {
  id: string;
  tenant_id: string;
  origin_id: string;
  name: string;
  country_code: string;
  postal_code: string;
  city: string;
  state_code: string | null;
  line1: string;
  line2: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type RateCardGroupRow = {
  id: string;
  tenant_id: string;
  group_id: string;
  name: string;
  is_public: boolean;
  is_draft: boolean;
  collection_type: CollectionType;
  created_at: string;
  updated_at: string;
};

export type RateCardCollectionRow = {
  id: string;
  tenant_id: string;
  collection_id: string;
  origin_id: string;
  name: string;
  vendor: string;
  vendor_service: string;
  collection_type: CollectionType;
  package_type: string | null;
  is_public: boolean;
  /** Present when revision publish is supported (memory store / new migrations). */
  active_revision_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type RateCardGroupMemberRow = {
  id: string;
  tenant_id: string;
  group_id: string;
  collection_id: string;
  membership: "owned" | "linked";
  created_at: string;
};

/** Mutable draft leaf before publish. */
export type DraftRateRow = {
  id: string;
  tenant_id: string;
  collection_id: string;
  pricing_kind: PricingKind;
  weight_from: number;
  weight_till: number | null;
  price_amt: number | null;
  price_ccy: string;
  weight_unit: string;
  markup: number | null;
  dest_code: string;
  dest_code_type: DestCodeType;
  vendor: string | null;
  vendor_service: string | null;
  created_at: string;
  updated_at: string;
};

/** Immutable published rate leaf. */
export type PublishedRateRow = DraftRateRow & {
  rate_id: string;
  revision_id: string;
};

export type RateCardRevisionRow = {
  id: string;
  tenant_id: string;
  collection_id: string;
  revision_id: string;
  published_at: string;
  published_by: string | null;
  supersedes_revision_id: string | null;
  rate_count: number;
};

export type RateCardAssignmentRow = {
  id: string;
  tenant_id: string;
  source_type: string;
  source_id: string;
  rate_card_collection_id: string;
  created_at: string;
};

export type RateCardGroupAssignmentRow = {
  id: string;
  tenant_id: string;
  source_type: string;
  source_id: string;
  group_id: string;
  created_at: string;
};

export type DomainEventRow = {
  id: string;
  tenant_id: string;
  type: string;
  resource_type: string;
  resource_id: string;
  data: Record<string, unknown>;
  created_at: string;
  idempotency_key: string | null;
};

export type RateCardStoreSnapshot = {
  origins: ShippingOriginRow[];
  groups: RateCardGroupRow[];
  collections: RateCardCollectionRow[];
  members: RateCardGroupMemberRow[];
  draftRates: DraftRateRow[];
  revisions: RateCardRevisionRow[];
  publishedRates: PublishedRateRow[];
  assignments: RateCardAssignmentRow[];
  groupAssignments: RateCardGroupAssignmentRow[];
  events: DomainEventRow[];
};

/** @deprecated Prefer DraftRateRow / PublishedRateRow. Kept for transitional callers. */
export type RateCardRowRecord = DraftRateRow;
