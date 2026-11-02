import { CarrierHttpError } from "@/integration/carrier-http";
import { listCarriers, runCarrierOp } from "@/svc/carrier-svc";
import { errorResponse } from "@/utils/common/app-error";

export function listCarriersApi() {
  return Response.json({ data: { carriers: listCarriers() } });
}

export async function runCarrierOpApi(
  carrier: string,
  op: string,
  request: Request,
) {
  try {
    const body = await readJson(request);
    const data = await runCarrierOp(carrier, op, body);
    return Response.json({ data });
  } catch (error) {
    if (error instanceof CarrierHttpError) {
      return Response.json(
        {
          error: {
            code: "CARRIER_ERROR",
            message: error.message,
            provider: { status: error.status, body: error.body },
          },
        },
        { status: 400 },
      );
    }
    return errorResponse(error);
  }
}

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
