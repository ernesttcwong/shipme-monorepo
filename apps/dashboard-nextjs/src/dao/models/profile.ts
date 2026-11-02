export type AppRole = "admin" | "user";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Profile = {
  id: string;
  legacy_strapi_id: number | null;
  username: string;
  email: string;
  display_name: string | null;
  provider: string;
  role: AppRole;
  user_type: string | null;
  acct_no: string | null;
  order_auto_approve: boolean;
  config: Json;
  export_to_address_id: string | null;
  export_from_address_id: string | null;
  blocked: boolean;
  created_at: string;
  updated_at: string;
};
