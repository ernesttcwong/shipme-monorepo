import { profileDao } from "@/dao/profile-dao";
import { createServerSupabaseClient } from "@/integration/supabase/server";
import { AppError } from "@/utils/common/app-error";

export async function requireCurrentProfile(requiredRole?: "admin") {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string") {
    throw new AppError(401, "UNAUTHENTICATED", "Sign in is required.");
  }

  const profile = await profileDao.findById(supabase, userId);

  if (!profile || profile.blocked) {
    throw new AppError(403, "ACCESS_DENIED", "This account cannot access ShipMe.");
  }

  if (requiredRole && profile.role !== requiredRole) {
    throw new AppError(403, "INSUFFICIENT_ROLE", "Admin access is required.");
  }

  return { profile, supabase };
}
