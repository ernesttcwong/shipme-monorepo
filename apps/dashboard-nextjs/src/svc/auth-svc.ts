import { profileDao } from "@/dao/profile-dao";
import { createServerSupabaseClient } from "@/integration/supabase/server";
import { AppError } from "@/utils/common/app-error";

export type LoginInput = {
  email: string;
  password: string;
  mode: "admin" | "customer";
};

export async function login(input: LoginInput) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const profile = await profileDao.findById(supabase, data.user.id);

  if (!profile || profile.blocked) {
    await supabase.auth.signOut();
    throw new AppError(403, "ACCESS_DENIED", "This account cannot access ShipMe.");
  }

  if (input.mode === "admin" && profile.role !== "admin") {
    await supabase.auth.signOut();
    throw new AppError(403, "INSUFFICIENT_ROLE", "Admin access is required.");
  }

  return {
    id: profile.id,
    email: profile.email,
    displayName: profile.display_name,
    role: profile.role,
  };
}

export async function logout() {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new AppError(500, "LOGOUT_FAILED", "Unable to end the session.");
  }
}
