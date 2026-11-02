import { listRateCardRevisionsApi } from "@/api/admin/rate-card-api";

type Ctx = { params: Promise<{ collectionId: string }> };

export async function GET(request: Request, context: Ctx) {
  const { collectionId } = await context.params;
  return listRateCardRevisionsApi(request, collectionId);
}
