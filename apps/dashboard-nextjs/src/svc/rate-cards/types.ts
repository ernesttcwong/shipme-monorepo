export const PRICING_KINDS = ["fixed", "per_kg", "markup"] as const;
export type PricingKind = (typeof PRICING_KINDS)[number];

export const COLLECTION_TYPES = ["freight", "total"] as const;
export type CollectionType = (typeof COLLECTION_TYPES)[number];

export const DEST_CODE_TYPES = ["country_alpha_2", "zone"] as const;
export type DestCodeType = (typeof DEST_CODE_TYPES)[number];

export type ShippingOrigin = {
  id?: string;
  tenantId: string;
  originId: string;
  name: string;
  countryCode: string;
  postalCode: string;
  city: string;
  stateCode?: string;
  line1: string;
  line2?: string;
  isDefault: boolean;
};

export type RateCardRow = {
  id?: string;
  collectionId: string;
  pricingKind: PricingKind;
  weightFrom: number;
  weightTill: number | null;
  priceAmt: number | null;
  priceCcy: string;
  weightUnit: string;
  markup: number | null;
  destCode: string;
  destCodeType: DestCodeType;
  vendor?: string;
  vendorService?: string;
};

export type RateCardCollection = {
  id: string;
  tenantId: string;
  collectionId: string;
  originId: string;
  name: string;
  vendor: string;
  vendorService: string;
  collectionType: CollectionType;
  packageType: string | null;
  isPublic: boolean;
};

export type RateCardGroup = {
  id: string;
  tenantId: string;
  groupId: string;
  name: string;
  isPublic: boolean;
  isDraft: boolean;
  collectionType: CollectionType;
};

export type MoneyQuote = {
  amount: number;
  currency: string;
};

export type MatchInput = {
  billableWeight: number;
  countryCode: string;
  zoneCode?: string;
};

export type PriceResult = {
  amount: number;
  currency: string;
  pricingKind: PricingKind;
  cost?: MoneyQuote;
};
