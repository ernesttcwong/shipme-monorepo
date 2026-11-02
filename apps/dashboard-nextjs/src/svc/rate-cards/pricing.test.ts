import { describe, expect, it } from "vitest";
import {
  applyMarkupPrice,
  calculateStoredPrice,
  matchRateCardRow,
  priceMatchedRow,
  roundUpMoney,
} from "./pricing";
import type { RateCardRow } from "./types";

function row(partial: Partial<RateCardRow> & Pick<RateCardRow, "pricingKind" | "destCode" | "destCodeType" | "weightFrom">): RateCardRow {
  return {
    collectionId: "rcc_test",
    weightTill: null,
    priceAmt: null,
    priceCcy: "HKD",
    weightUnit: "KG",
    markup: null,
    ...partial,
  };
}

describe("roundUpMoney", () => {
  it("rounds up to two decimals", () => {
    expect(roundUpMoney(10.001)).toBe(10.01);
    expect(roundUpMoney(86 * 2.1)).toBe(180.6);
  });
});

describe("matchRateCardRow", () => {
  const rows = [
    row({
      pricingKind: "per_kg",
      weightFrom: 0.5,
      weightTill: 20,
      priceAmt: 86,
      destCode: "US",
      destCodeType: "country_alpha_2",
    }),
    row({
      pricingKind: "per_kg",
      weightFrom: 0.5,
      weightTill: 20,
      priceAmt: 50,
      destCode: "Z1",
      destCodeType: "zone",
    }),
    row({
      pricingKind: "fixed",
      weightFrom: 0.5,
      weightTill: 0.5,
      priceAmt: 120,
      destCode: "JP",
      destCodeType: "country_alpha_2",
    }),
  ];

  it("prefers country over zone", () => {
    const matched = matchRateCardRow(rows, {
      billableWeight: 2,
      countryCode: "US",
      zoneCode: "Z1",
    });
    expect(matched?.destCode).toBe("US");
  });

  it("uses zone when country missing", () => {
    const matched = matchRateCardRow(rows, {
      billableWeight: 2,
      countryCode: "DE",
      zoneCode: "Z1",
    });
    expect(matched?.destCode).toBe("Z1");
  });

  it("matches fixed only on exact weight", () => {
    expect(
      matchRateCardRow(rows, { billableWeight: 0.5, countryCode: "JP" })?.priceAmt,
    ).toBe(120);
    expect(
      matchRateCardRow(rows, { billableWeight: 1, countryCode: "JP" }),
    ).toBeNull();
  });
});

describe("priceMatchedRow", () => {
  it("prices per_kg with ceil", () => {
    const price = priceMatchedRow({
      row: row({
        pricingKind: "per_kg",
        weightFrom: 0.5,
        weightTill: 30,
        priceAmt: 90,
        destCode: "US",
        destCodeType: "country_alpha_2",
      }),
      billableWeight: 2,
    });
    expect(price).toEqual({
      amount: 180,
      currency: "HKD",
      pricingKind: "per_kg",
    });
  });

  it("applies markup over cheapest credential", () => {
    const price = applyMarkupPrice(
      row({
        pricingKind: "markup",
        weightFrom: 0,
        weightTill: null,
        markup: 0.15,
        destCode: "US",
        destCodeType: "country_alpha_2",
      }),
      { amount: 100, currency: "HKD" },
    );
    expect(price.amount).toBe(115);
    expect(price.cost?.amount).toBe(100);
  });

  it("rejects markup without credential quotes", () => {
    expect(() =>
      priceMatchedRow({
        row: row({
          pricingKind: "markup",
          weightFrom: 0,
          weightTill: null,
          markup: 0.1,
          destCode: "US",
          destCodeType: "country_alpha_2",
        }),
        billableWeight: 1,
      }),
    ).toThrow(/credential/);
  });

  it("rejects fixed/per_kg without priceAmt", () => {
    expect(() =>
      calculateStoredPrice(
        row({
          pricingKind: "per_kg",
          weightFrom: 1,
          weightTill: 10,
          destCode: "US",
          destCodeType: "country_alpha_2",
        }),
        2,
      ),
    ).toThrow(/priceAmt/);
  });
});
