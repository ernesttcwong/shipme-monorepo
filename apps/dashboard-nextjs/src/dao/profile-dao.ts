import type { Profile } from "@/dao/models/profile";
import type { Database } from "@/integration/supabase/database.types";
import { AppError } from "@/utils/common/app-error";
import type { SupabaseClient } from "@supabase/supabase-js";

const PROFILE_COLUMNS =
  "id,legacy_strapi_id,username,email,display_name,provider,role,user_type,acct_no,order_auto_approve,config,export_to_address_id,export_from_address_id,blocked,created_at,updated_at" as const;

export const profileDao = {
  async findById(client: SupabaseClient<Database>, id: string) {
    const { data, error } = await client
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(error);
      throw new AppError(
        500,
        "PROFILE_READ_FAILED",
        "Unable to load the user profile.",
      );
    }

    return data;
  },

  async list(client: SupabaseClient<Database>, limit = 100) {
    const { data, error } = await client
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error(error);
      throw new AppError(
        500,
        "PROFILE_LIST_FAILED",
        "Unable to load user profiles.",
      );
    }

    return data satisfies Profile[];
  },
};
