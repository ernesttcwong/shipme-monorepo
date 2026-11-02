import { publishRateCardCollectionApi } from "@/api/admin/rate-card-api";

type Ctx = { params: Promise<{ collectionId: string }> };

export async function POST(request: Request, context: Ctx) {
  const { collectionId } = await context.params;
  return publishRateCardCollectionApi(request, collectionId);
}
