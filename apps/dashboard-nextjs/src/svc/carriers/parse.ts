import { AppError } from "@/utils/common/app-error";
import { asNumber, asRecord, asString } from "@/integration/carrier-http";
import type {
  Address,
  OrderRequest,
  CancelRequest,
  Commodity,
  Money,
  Parcel,
  PickupPiece,
  PickupRequest,
  RateRequest,
  TrackRequest,
} from "./types";

export function parseRateRequest(body: unknown): RateRequest {
  const row = asRecord(body);
  return {
    from: parseAddress(row.from, "from"),
    to: parseAddress(row.to, "to"),
    parcels: parseParcels(row.parcels),
    service: asString(row.service),
    shipAt: asString(row.shipAt),
    declaredValue: parseMoney(row.declaredValue),
  };
}

export function parseOrderRequest(body: unknown): OrderRequest {
  const rate = parseRateRequest(body);
  const row = asRecord(body);
  const service = asString(row.service);
  if (!service) {
    throw new AppError(400, "INVALID_REQUEST", "service is required to order.");
  }
  return {
    ...rate,
    service,
    contents: parseContents(row.contents),
    incoterm: asString(row.incoterm),
  };
}

export function parseTrackRequest(body: unknown): TrackRequest {
  const trackingNumber = asString(asRecord(body).trackingNumber);
  if (!trackingNumber) {
    throw new AppError(400, "INVALID_REQUEST", "trackingNumber is required.");
  }
  return { trackingNumber };
}

export function parseCancelRequest(body: unknown): CancelRequest {
  const row = asRecord(body);
  const trackingNumber = asString(row.trackingNumber);
  if (!trackingNumber) {
    throw new AppError(400, "INVALID_REQUEST", "trackingNumber is required.");
  }
  return {
    trackingNumber,
    senderCountryCode: asString(row.senderCountryCode),
  };
}

export function parsePickupRequest(body: unknown): PickupRequest {
  const row = asRecord(body);
  const pieces = parsePieces(row.pieces);
  const totalWeightKg = asNumber(row.totalWeightKg);
  const readyAt = asString(row.readyAt);
  const closeAt = asString(row.closeAt);
  if (!readyAt || !closeAt) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "readyAt and closeAt are required.",
    );
  }
  if (totalWeightKg == null) {
    throw new AppError(400, "INVALID_REQUEST", "totalWeightKg is required.");
  }
  return {
    address: parseAddress(row.address, "address"),
    readyAt,
    closeAt,
    totalWeightKg,
    pieces,
    instructions: asString(row.instructions),
  };
}

function parseAddress(value: unknown, field: string): Address {
  const row = asRecord(value);
  const name = asString(row.name);
  const line1 = asString(row.line1);
  const city = asString(row.city);
  const postalCode = asString(row.postalCode);
  const countryCode = asString(row.countryCode);
  if (!name || !line1 || !city || !postalCode || !countryCode) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      `${field} needs name, line1, city, postalCode, and countryCode.`,
    );
  }
  return {
    name,
    line1,
    city,
    postalCode,
    countryCode,
    company: asString(row.company),
    phone: asString(row.phone),
    email: asString(row.email),
    line2: asString(row.line2),
    stateCode: asString(row.stateCode),
    residential: row.residential === true,
  };
}

function parseParcels(value: unknown): Parcel[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AppError(400, "INVALID_REQUEST", "parcels must be a non-empty array.");
  }
  return value.map((item, index) => {
    const row = asRecord(item);
    const weightKg = asNumber(row.weightKg);
    const lengthCm = asNumber(row.lengthCm);
    const widthCm = asNumber(row.widthCm);
    const heightCm = asNumber(row.heightCm);
    if (
      weightKg == null ||
      lengthCm == null ||
      widthCm == null ||
      heightCm == null
    ) {
      throw new AppError(
        400,
        "INVALID_REQUEST",
        `parcels[${index}] needs weightKg, lengthCm, widthCm, and heightCm.`,
      );
    }
    return { weightKg, lengthCm, widthCm, heightCm };
  });
}

function parseContents(value: unknown): Commodity[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value)) {
    throw new AppError(400, "INVALID_REQUEST", "contents must be an array.");
  }
  return value.map((item, index) => {
    const row = asRecord(item);
    const description = asString(row.description);
    const quantity = asNumber(row.quantity);
    const amount = asNumber(row.value);
    if (!description || quantity == null || amount == null) {
      throw new AppError(
        400,
        "INVALID_REQUEST",
        `contents[${index}] needs description, quantity, and value.`,
      );
    }
    return {
      description,
      quantity,
      value: amount,
      currency: asString(row.currency),
      hsCode: asString(row.hsCode),
      originCountryCode: asString(row.originCountryCode),
    };
  });
}

function parsePieces(value: unknown): PickupPiece[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AppError(400, "INVALID_REQUEST", "pieces must be a non-empty array.");
  }
  return value.map((item, index) => {
    const row = asRecord(item);
    const quantity = asNumber(row.quantity);
    const destinationCountryCode = asString(row.destinationCountryCode);
    if (quantity == null || !destinationCountryCode) {
      throw new AppError(
        400,
        "INVALID_REQUEST",
        `pieces[${index}] needs quantity and destinationCountryCode.`,
      );
    }
    return {
      quantity,
      destinationCountryCode,
      service: asString(row.service),
    };
  });
}

function parseMoney(value: unknown): Money | undefined {
  if (value == null) return undefined;
  const row = asRecord(value);
  const amount = asNumber(row.amount);
  const currency = asString(row.currency);
  if (amount == null || !currency) {
    throw new AppError(
      400,
      "INVALID_REQUEST",
      "declaredValue needs amount and currency.",
    );
  }
  return { amount, currency };
}
