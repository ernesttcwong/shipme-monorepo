import { dhlCarrier } from "./dhl";
import { fedexCarrier } from "./fedex";
import type { Carrier, CarrierId } from "./types";
import { CARRIER_IDS } from "./types";
import { upsCarrier } from "./ups";

const CARRIERS: Record<CarrierId, Carrier> = {
  dhl: dhlCarrier,
  ups: upsCarrier,
  fedex: fedexCarrier,
};

export function getCarrier(id: CarrierId): Carrier {
  return CARRIERS[id];
}

export function isCarrierId(value: string): value is CarrierId {
  return (CARRIER_IDS as readonly string[]).includes(value);
}

export { CARRIER_IDS, CARRIER_OPS } from "./types";
export type { Carrier, CarrierId, CarrierOp } from "./types";
