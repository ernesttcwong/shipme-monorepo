import type {
  MatchInput,
  MoneyQuote,
  PriceResult,
  PricingKind,
  RateCardRow,
} from "./types";

/** Round up to two decimal places, matching ShipMe quote math. */
export function roundUpMoney(amount: number): number {
  return Math.ceil(amount * 100 - Number.EPSILON) / 100;
}

export function inferPricingKind(row: {
  pricingKind?: PricingKind | null;
  weightFrom: number;
  weightTill: number | null;
  markup?: number | null;
}): PricingKind {
  if (row.pricingKind) return row.pricingKind;
  if (row.markup != null) return "markup";
  if (row.weightTill == null || row.weightFrom < row.weightTill) return "per_kg";
  return "fixed";
}

export function rowCoversWeight(row: RateCardRow, billableWeight: number): boolean {
  if (billableWeight < row.weightFrom) return false;
  const kind = inferPricingKind(row);
  if (kind === "fixed") {
    return row.weightTill != null && billableWeight === row.weightFrom;
  }
  if (row.weightTill == null) return true;
  return billableWeight <= row.weightTill;
}

/**
 * Prefer country rows over zone rows. Among matches, take the highest
 * weight_from band, matching ShipMe findRateCard.
 */
export function matchRateCardRow(
  rows: RateCardRow[],
  input: MatchInput,
): RateCardRow | null {
  const countryMatches = rows.filter(
    (row) =>
      row.destCodeType === "country_alpha_2" &&
      row.destCode === input.countryCode &&
      rowCoversWeight(row, input.billableWeight),
  );
  const zoneMatches =
    input.zoneCode == null
      ? []
      : rows.filter(
          (row) =>
            row.destCodeType === "zone" &&
            row.destCode === input.zoneCode &&
            rowCoversWeight(row, input.billableWeight),
        );

  const pool = countryMatches.length > 0 ? countryMatches : zoneMatches;
  if (pool.length === 0) return null;

  return pool.reduce((best, row) =>
    row.weightFrom > best.weightFrom ? row : best,
  );
}

export function calculateStoredPrice(
  row: RateCardRow,
  billableWeight: number,
): PriceResult {
  const kind = inferPricingKind(row);
  if (kind === "markup") {
    throw new Error("markup rows need a credential rate; use applyMarkupPrice");
  }
  if (row.priceAmt == null) {
    throw new Error("fixed and per_kg rows require priceAmt");
  }
  if (!rowCoversWeight(row, billableWeight)) {
    throw new Error("billable weight is outside the matched row band");
  }

  if (kind === "fixed") {
    return {
      amount: roundUpMoney(row.priceAmt),
      currency: row.priceCcy,
      pricingKind: "fixed",
    };
  }

  return {
    amount: roundUpMoney(row.priceAmt * billableWeight),
    currency: row.priceCcy,
    pricingKind: "per_kg",
  };
}

export function pickCheapestQuote(quotes: MoneyQuote[]): MoneyQuote | null {
  const usable = quotes.filter(
    (quote) => Number.isFinite(quote.amount) && quote.amount >= 0 && quote.currency,
  );
  if (usable.length === 0) return null;
  return usable.reduce((best, quote) =>
    quote.amount < best.amount ? quote : best,
  );
}

/** `markup` is a fraction, e.g. 0.15 means 15%. */
export function applyMarkupPrice(
  row: RateCardRow,
  cost: MoneyQuote,
): PriceResult {
  const kind = inferPricingKind(row);
  if (kind !== "markup") {
    throw new Error("applyMarkupPrice requires a markup row");
  }
  if (row.markup == null) {
    throw new Error("markup rows require markup");
  }
  return {
    amount: roundUpMoney(cost.amount * (1 + row.markup)),
    currency: cost.currency,
    pricingKind: "markup",
    cost,
  };
}

export function priceMatchedRow(params: {
  row: RateCardRow;
  billableWeight: number;
  credentialQuotes?: MoneyQuote[];
}): PriceResult {
  const kind = inferPricingKind(params.row);
  if (kind !== "markup") {
    return calculateStoredPrice(params.row, params.billableWeight);
  }
  const cheapest = pickCheapestQuote(params.credentialQuotes ?? []);
  if (!cheapest) {
    throw new Error("no credential rate available for markup pricing");
  }
  return applyMarkupPrice(params.row, cheapest);
}
