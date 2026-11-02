import { listRateCardGroupMembersApi } from "@/api/admin/rate-card-api";

type Ctx = { params: Promise<{ groupId: string }> };

export async function GET(request: Request, context: Ctx) {
  const { groupId } = await context.params;
  return listRateCardGroupMembersApi(request, groupId);
}
