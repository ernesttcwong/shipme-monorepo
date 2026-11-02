import type {
  RateCardAssignmentRow,
  RateCardCollectionRow,
  RateCardGroupAssignmentRow,
  RateCardGroupMemberRow,
  RateCardGroupRow,
  RateCardRowRecord,
  ShippingOriginRow,
} from "@/dao/models/rate-card";
import type { AppRole, Json, Profile } from "@/dao/models/profile";

type ProfileInsert = {
  id: string;
  legacy_strapi_id?: number | null;
  username: string;
  email: string;
  display_name?: string | null;
  provider?: string;
  role?: AppRole;
  user_type?: string | null;
  acct_no?: string | null;
  order_auto_approve?: boolean;
  config?: Json;
  export_to_address_id?: string | null;
  export_from_address_id?: string | null;
  blocked?: boolean;
  created_at?: string;
  updated_at?: string;
};

type ProfileUpdate = Partial<ProfileInsert>;

type OriginInsert = {
  id?: string;
  tenant_id: string;
  origin_id: string;
  name: string;
  country_code: string;
  postal_code?: string;
  city?: string;
  state_code?: string | null;
  line1?: string;
  line2?: string | null;
  is_default?: boolean;
  created_at?: string;
  updated_at?: string;
};

type GroupInsert = {
  id?: string;
  tenant_id: string;
  group_id: string;
  name: string;
  is_public?: boolean;
  is_draft?: boolean;
  collection_type?: string;
  created_at?: string;
  updated_at?: string;
};

type CollectionInsert = {
  id?: string;
  tenant_id: string;
  collection_id: string;
  origin_id: string;
  name: string;
  vendor: string;
  vendor_service: string;
  collection_type?: string;
  package_type?: string | null;
  is_public?: boolean;
  created_at?: string;
  updated_at?: string;
};

type MemberInsert = {
  id?: string;
  tenant_id: string;
  group_id: string;
  collection_id: string;
  membership?: string;
  created_at?: string;
};

type RateCardInsert = {
  id?: string;
  tenant_id: string;
  collection_id: string;
  pricing_kind: string;
  weight_from: number;
  weight_till?: number | null;
  price_amt?: number | null;
  price_ccy?: string;
  weight_unit?: string;
  markup?: number | null;
  dest_code: string;
  dest_code_type: string;
  vendor?: string | null;
  vendor_service?: string | null;
  created_at?: string;
  updated_at?: string;
};

type AssignmentInsert = {
  id?: string;
  tenant_id: string;
  source_type: string;
  source_id: string;
  rate_card_collection_id: string;
  created_at?: string;
};

type GroupAssignmentInsert = {
  id?: string;
  tenant_id: string;
  source_type: string;
  source_id: string;
  group_id: string;
  created_at?: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      shipping_origins: {
        Row: ShippingOriginRow;
        Insert: OriginInsert;
        Update: Partial<OriginInsert>;
        Relationships: [];
      };
      rate_card_groups: {
        Row: RateCardGroupRow;
        Insert: GroupInsert;
        Update: Partial<GroupInsert>;
        Relationships: [];
      };
      rate_card_collections: {
        Row: RateCardCollectionRow;
        Insert: CollectionInsert;
        Update: Partial<CollectionInsert>;
        Relationships: [];
      };
      rate_card_group_members: {
        Row: RateCardGroupMemberRow;
        Insert: MemberInsert;
        Update: Partial<MemberInsert>;
        Relationships: [];
      };
      rate_cards: {
        Row: RateCardRowRecord;
        Insert: RateCardInsert;
        Update: Partial<RateCardInsert>;
        Relationships: [];
      };
      rate_card_assignments: {
        Row: RateCardAssignmentRow;
        Insert: AssignmentInsert;
        Update: Partial<AssignmentInsert>;
        Relationships: [];
      };
      rate_card_group_assignments: {
        Row: RateCardGroupAssignmentRow;
        Insert: GroupAssignmentInsert;
        Update: Partial<GroupAssignmentInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
