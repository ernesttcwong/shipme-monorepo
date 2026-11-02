import { AppError } from "@/utils/common/app-error";
import { getCarrier, isCarrierId } from "./carriers/carrier";
import { credentialFromEnv, credentialStatus } from "./carriers/credentials";
import {
  parseCancelRequest,
  parseOrderRequest,
  parsePickupRequest,
  parseRateRequest,
  parseTrackRequest,
} from "./carriers/parse";
import { CARRIER_IDS, CARRIER_OPS, type CarrierOp } from "./carriers/types";

export function listCarriers() {
  return CARRIER_IDS.map((id) => ({
    id,
    ops: CARRIER_OPS,
    ...credentialStatus(id),
  }));
}

export async function runCarrierOp(
  carrierId: string,
  op: string,
  body: unknown,
) {
  if (!isCarrierId(carrierId)) {
    throw new AppError(404, "UNKNOWN_CARRIER", `Unknown carrier: ${carrierId}`);
  }
  if (!isCarrierOp(op)) {
    throw new AppError(404, "UNKNOWN_OP", `Unknown carrier operation: ${op}`);
  }

  const carrier = getCarrier(carrierId);
  const cred = credentialFromEnv(carrierId);

  switch (op) {
    case "rate":
      return { quotes: await carrier.rate(parseRateRequest(body), cred) };
    case "order":
      return { order: await carrier.order(parseOrderRequest(body), cred) };
    case "track":
      return { tracking: await carrier.track(parseTrackRequest(body), cred) };
    case "cancel":
      return { cancel: await carrier.cancel(parseCancelRequest(body), cred) };
    case "pickup":
      return { pickup: await carrier.pickup(parsePickupRequest(body), cred) };
  }
}

function isCarrierOp(value: string): value is CarrierOp {
  return (CARRIER_OPS as readonly string[]).includes(value);
}
