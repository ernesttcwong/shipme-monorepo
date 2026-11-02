import {
  listRateCardRowsApi,
  replaceRateCardRowsApi,
} from "@/api/admin/rate-card-api";

export async function GET(
  request: Request,
  context: { params: Promise<{ collectionId: string }> },
) {
  const { collectionId } = await context.params;
  return listRateCardRowsApi(request, collectionId);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ collectionId: string }> },
) {
  const { collectionId } = await context.params;
  return replaceRateCardRowsApi(request, collectionId);
}
