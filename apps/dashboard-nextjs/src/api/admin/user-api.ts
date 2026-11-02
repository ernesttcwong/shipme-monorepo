import { listProfilesForAdmin } from "@/svc/profile-svc";
import { errorResponse } from "@/utils/common/app-error";

export async function listUsersApi() {
  try {
    const profiles = await listProfilesForAdmin();
    return Response.json({ data: { profiles } });
  } catch (error) {
    return errorResponse(error);
  }
}
