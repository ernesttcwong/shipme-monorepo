import type { CollectionType, DestCodeType, PricingKind } from "@/svc/rate-cards/types";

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

export type RateCardRowRecord = {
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
