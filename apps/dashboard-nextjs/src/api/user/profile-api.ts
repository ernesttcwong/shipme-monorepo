import { getCurrentProfile } from "@/svc/profile-svc";
import { errorResponse } from "@/utils/common/app-error";

export async function currentProfileApi() {
  try {
    const profile = await getCurrentProfile();
    return Response.json({ data: { profile } });
  } catch (error) {
    return errorResponse(error);
  }
}
