import { asArray, asNumber, asRecord, asString } from "@/integration/carrier-http";
import { createUpsClient } from "@/integration/ups/client";
import type {
  Address,
  OrderResult,
  CancelResult,
  Carrier,
  PickupResult,
  RateQuote,
  RateRequest,
} from "./types";
import { compactDate, compactTime, firstCommodity, streetLines } from "./map";

const DEFAULT_SERVICE = "65";
const PACKAGE_CODE = "02";

export const upsCarrier: Carrier = {
  id: "ups",

  async rate(req, cred) {
    const client = createUpsClient(cred);
    const shop = !req.service;
    const { data } = await client.rate(
      {
        RateRequest: {
          Request: { RequestOption: shop ? "Shoptimeintransit" : "Ratetimeintransit" },
          Shipment: {
            Shipper: {
              ShipperNumber: cred.accountNumber,
              Address: upsAddress(req.from),
            },
            ShipFrom: { Address: upsAddress(req.from) },
            ShipTo: { Address: upsAddress(req.to) },
            Service: req.service ? { Code: req.service } : undefined,
            Package: req.parcels.map(upsParcel),
            PaymentDetails: {
              ShipmentCharge: [
                {
                  Type: "01",
                  BillShipper: { AccountNumber: cred.accountNumber },
                },
              ],
            },
            ShipmentRatingOptions: { NegotiatedRatesIndicator: "" },
          },
        },
      },
      shop,
    );

    const rated = asArray(
      asRecord(asRecord(data).RateResponse).RatedShipment,
    );
    return rated.flatMap((row): RateQuote[] => {
      const shipment = asRecord(row);
      const negotiated = asRecord(
        asRecord(shipment.NegotiatedRateCharges).TotalCharge,
      );
      const published = asRecord(shipment.TotalCharges);
      const amount =
        asNumber(negotiated.MonetaryValue) ?? asNumber(published.MonetaryValue);
      const currency =
        asString(negotiated.CurrencyCode) ?? asString(published.CurrencyCode);
      const service = asString(asRecord(shipment.Service).Code);
      if (amount == null || !currency || !service) return [];
      return [
        {
          carrier: "ups",
          service,
          total: { amount, currency },
          transitDays: asNumber(
            asRecord(shipment.GuaranteedDelivery).BusinessDaysInTransit,
          ),
          raw: row,
        },
      ];
    });
  },

  async order(req, cred): Promise<OrderResult> {
    const client = createUpsClient(cred);
    const item = firstCommodity(req.contents, req.declaredValue);
    const shipFrom = upsParty(req.from);
    const { data } = await client.order({
      ShipmentRequest: {
        Shipment: {
          Description: item.description,
          Shipper: { ...shipFrom, ShipperNumber: cred.accountNumber },
          ShipFrom: shipFrom,
          ShipTo: upsParty(req.to),
          PaymentInformation: {
            ShipmentCharge: [
              {
                Type: "01",
                BillShipper: { AccountNumber: cred.accountNumber },
              },
            ],
          },
          Service: { Code: req.service || DEFAULT_SERVICE },
          Package: req.parcels.map((parcel) => ({
            Description: item.description,
            ...upsParcel(parcel),
            Packaging: { Code: PACKAGE_CODE },
          })),
          ShipmentRatingOptions: { NegotiatedRatesIndicator: "" },
        },
        LabelSpecification: {
          LabelImageFormat: { Code: "PNG" },
        },
      },
    });

    const results = asRecord(asRecord(data).ShipmentResponse).ShipmentResults;
    const shipment = asRecord(results);
    const packageResults = asArray(shipment.PackageResults).map(asRecord);
    const firstPackage = packageResults[0] ?? {};

    return {
      carrier: "ups",
      trackingNumber:
        asString(shipment.ShipmentIdentificationNumber) ??
        asString(firstPackage.TrackingNumber) ??
        "",
      labels: packageResults.map((pkg) => ({
        type: "label",
        format: asString(asRecord(pkg.ShippingLabel).ImageFormat) ?? "PNG",
        contentBase64: asString(asRecord(pkg.ShippingLabel).GraphicImage),
      })),
      raw: data,
    };
  },

  async track(req, cred) {
    const client = createUpsClient(cred);
    const { data } = await client.track(req.trackingNumber);
    const shipment = asRecord(
      asArray(asRecord(asRecord(data).trackResponse).shipment)[0],
    );
    const pkg = asRecord(asArray(shipment.package)[0]);
    const activities = asArray(pkg.activity).map((activity) => {
      const row = asRecord(activity);
      const status = asRecord(row.status);
      const location = asRecord(asRecord(row.location).address);
      return {
        time: [asString(row.date), asString(row.time)].filter(Boolean).join("T"),
        status: asString(status.type) ?? asString(status.code) ?? "",
        description: asString(status.description),
        location: [asString(location.city), asString(location.countryCode)]
          .filter(Boolean)
          .join(", "),
      };
    });

    return {
      carrier: "ups",
      trackingNumber:
        asString(asRecord(asArray(pkg.trackingNumber)[0]).number) ??
        asString(pkg.trackingNumber) ??
        req.trackingNumber,
      status: activities[0]?.status ?? "unknown",
      events: activities,
      raw: data,
    };
  },

  async cancel(req, cred): Promise<CancelResult> {
    const client = createUpsClient(cred);
    const { data } = await client.cancel(req.trackingNumber);
    const status = asString(
      asRecord(asRecord(asRecord(data).VoidShipmentResponse).SummaryResult)
        .Status,
    );
    return {
      carrier: "ups",
      cancelled: !status || status === "1" || status.toLowerCase() === "success",
      raw: data,
    };
  },

  async pickup(req, cred): Promise<PickupResult> {
    const client = createUpsClient(cred);
    const { data } = await client.pickup({
      PickupCreationRequest: {
        RatePickupIndicator: "N",
        Shipper: {
          Account: {
            AccountNumber: cred.accountNumber,
            AccountCountryCode: req.address.countryCode,
          },
        },
        PickupDateInfo: {
          ReadyTime: compactTime(req.readyAt),
          CloseTime: compactTime(req.closeAt),
          PickupDate: compactDate(req.readyAt),
        },
        PickupAddress: {
          CompanyName: (req.address.company || req.address.name).slice(0, 27),
          ContactName: req.address.name.slice(0, 22),
          AddressLine: req.address.line1.slice(0, 73),
          City: req.address.city,
          StateProvince: req.address.stateCode || req.address.countryCode,
          PostalCode: req.address.postalCode,
          CountryCode: req.address.countryCode,
          ResidentialIndicator: req.address.residential ? "Y" : "N",
          Phone: { Number: req.address.phone ?? "" },
        },
        AlternateAddressIndicator: "Y",
        PickupPiece: req.pieces.map((piece) => ({
          ServiceCode: (piece.service || DEFAULT_SERVICE).padStart(3, "0"),
          Quantity: `${piece.quantity}`,
          DestinationCountryCode: piece.destinationCountryCode,
          ContainerCode: PACKAGE_CODE,
        })),
        TotalWeight: {
          Weight: `${req.totalWeightKg}`,
          UnitOfMeasurement: "KGS",
        },
        OverweightIndicator: "N",
        PaymentMethod: "01",
        SpecialInstruction: req.instructions,
      },
    });

    const body = asRecord(asRecord(data).PickupCreationResponse);
    return {
      carrier: "ups",
      confirmationNumber: asString(body.PRN) ?? "",
      raw: data,
    };
  },
};

function upsAddress(address: Address) {
  return {
    AddressLine: streetLines(address),
    City: address.city,
    StateProvinceCode: address.stateCode,
    PostalCode: address.postalCode,
    CountryCode: address.countryCode,
    ...(address.residential ? { ResidentialAddressIndicator: "1" } : {}),
  };
}

function upsParty(address: Address) {
  return {
    Name: address.company || address.name,
    AttentionName: address.name,
    Phone: { Number: address.phone ?? "" },
    EMailAddress: address.email,
    Address: upsAddress(address),
  };
}

function upsParcel(parcel: RateRequest["parcels"][number]) {
  return {
    PackagingType: { Code: PACKAGE_CODE },
    Dimensions: {
      UnitOfMeasurement: { Code: "CM" },
      Length: `${parcel.lengthCm}`,
      Width: `${parcel.widthCm}`,
      Height: `${parcel.heightCm}`,
    },
    PackageWeight: {
      UnitOfMeasurement: { Code: "KGS" },
      Weight: `${parcel.weightKg}`,
    },
  };
}
