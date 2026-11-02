import { profileDao } from "@/dao/profile-dao";
import { requireCurrentProfile } from "@/svc/session-svc";

export async function getCurrentProfile() {
  const { profile } = await requireCurrentProfile();
  return profile;
}

export async function listProfilesForAdmin() {
  const { supabase } = await requireCurrentProfile("admin");
  return profileDao.list(supabase);
}
