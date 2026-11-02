import { runCarrierOpApi } from "@/api/admin/carrier-api";

export async function POST(
  request: Request,
  context: { params: Promise<{ carrier: string; op: string }> },
) {
  const { carrier, op } = await context.params;
  return runCarrierOpApi(carrier, op, request);
}
