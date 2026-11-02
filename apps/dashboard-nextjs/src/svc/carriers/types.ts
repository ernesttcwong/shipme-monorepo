export const CARRIER_IDS = ["dhl", "ups", "fedex"] as const;
export type CarrierId = (typeof CARRIER_IDS)[number];

export const CARRIER_OPS = ["rate", "order", "track", "cancel", "pickup"] as const;
export type CarrierOp = (typeof CARRIER_OPS)[number];

export type Money = {
  amount: number;
  currency: string;
};

export type Address = {
  name: string;
  company?: string;
  phone?: string;
  email?: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  countryCode: string;
  stateCode?: string;
  residential?: boolean;
};

export type Parcel = {
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
};

export type Commodity = {
  description: string;
  quantity: number;
  value: number;
  currency?: string;
  hsCode?: string;
  originCountryCode?: string;
};

export type CarrierCredential = {
  accountNumber: string;
  baseUrl: string;
  username?: string;
  password?: string;
  clientId?: string;
  clientSecret?: string;
  trackClientId?: string;
  trackClientSecret?: string;
};

export type RateRequest = {
  from: Address;
  to: Address;
  parcels: Parcel[];
  service?: string;
  shipAt?: string;
  declaredValue?: Money;
};

export type RateQuote = {
  carrier: CarrierId;
  service: string;
  serviceName?: string;
  total: Money;
  transitDays?: number;
  raw?: unknown;
};

export type OrderRequest = RateRequest & {
  service: string;
  contents?: Commodity[];
  incoterm?: string;
};

export type OrderResult = {
  carrier: CarrierId;
  trackingNumber: string;
  pickupConfirmationNumber?: string;
  labels?: { type: string; format: string; contentBase64?: string }[];
  raw?: unknown;
};

export type TrackRequest = {
  trackingNumber: string;
};

export type TrackEvent = {
  time?: string;
  status: string;
  description?: string;
  location?: string;
};

export type TrackResult = {
  carrier: CarrierId;
  trackingNumber: string;
  status: string;
  events: TrackEvent[];
  raw?: unknown;
};

export type CancelRequest = {
  trackingNumber: string;
  senderCountryCode?: string;
};

export type CancelResult = {
  carrier: CarrierId;
  cancelled: boolean;
  raw?: unknown;
};

export type PickupPiece = {
  quantity: number;
  destinationCountryCode: string;
  service?: string;
};

export type PickupRequest = {
  address: Address;
  readyAt: string;
  closeAt: string;
  totalWeightKg: number;
  pieces: PickupPiece[];
  instructions?: string;
};

export type PickupResult = {
  carrier: CarrierId;
  confirmationNumber: string;
  raw?: unknown;
};

export type Carrier = {
  readonly id: CarrierId;
  rate(req: RateRequest, cred: CarrierCredential): Promise<RateQuote[]>;
  order(req: OrderRequest, cred: CarrierCredential): Promise<OrderResult>;
  track(req: TrackRequest, cred: CarrierCredential): Promise<TrackResult>;
  cancel(req: CancelRequest, cred: CarrierCredential): Promise<CancelResult>;
  pickup(req: PickupRequest, cred: CarrierCredential): Promise<PickupResult>;
};
