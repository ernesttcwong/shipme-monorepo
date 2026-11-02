import { createDhlClient } from "@/integration/dhl/client";
import { asArray, asNumber, asRecord, asString } from "@/integration/carrier-http";
import type {
  Address,
  Carrier,
  RateQuote,
  RateRequest,
} from "./types";
import { datePart, firstCommodity, hongKongDateTime } from "./map";

const DEFAULT_SERVICE = "P";

export const dhlCarrier: Carrier = {
  id: "dhl",

  async rate(req, cred) {
    const client = createDhlClient(cred);
    const { data } = await client.rate({
      plannedShippingDateAndTime: hongKongDateTime(req.shipAt),
      pickup: { isRequested: false },
      unitOfMeasurement: "metric",
      isCustomsDeclarable: true,
      accounts: [{ typeCode: "shipper", number: cred.accountNumber }],
      customerDetails: {
        shipperDetails: dhlAddress(req.from),
        receiverDetails: dhlAddress(req.to),
      },
      packages: req.parcels.map(dhlParcel),
      ...(req.service
        ? {
            productsAndServices: [
              { productCode: req.service, localProductCode: req.service },
            ],
          }
        : { productTypeCode: "all" }),
    });

    const products = asArray(asRecord(data).products);
    return products.flatMap((product): RateQuote[] => {
      const row = asRecord(product);
      const prices = asArray(row.totalPrice).map(asRecord);
      const billed =
        prices.find((price) => price.currencyType === "BILLC") ?? prices[0];
      const amount = asNumber(billed?.price);
      const currency = asString(billed?.priceCurrency);
      const service = asString(row.productCode);
      if (amount == null || !currency || !service) return [];

      const delivery = asRecord(row.deliveryCapabilities);
      return [
        {
          carrier: "dhl",
          service,
          serviceName: asString(row.productName),
          total: { amount, currency },
          transitDays: asNumber(delivery.totalTransitDays),
          raw: product,
        },
      ];
    });
  },

  async order(req, cred) {
    const client = createDhlClient(cred);
    const item = firstCommodity(req.contents, req.declaredValue);
    const { data } = await client.order({
      plannedShippingDateAndTime: hongKongDateTime(req.shipAt),
      pickup: { isRequested: false },
      productCode: req.service || DEFAULT_SERVICE,
      localProductCode: req.service || DEFAULT_SERVICE,
      getRateEstimates: true,
      accounts: [{ typeCode: "shipper", number: cred.accountNumber }],
      customerDetails: {
        shipperDetails: dhlParty(req.from),
        receiverDetails: dhlParty(req.to),
      },
      content: {
        packages: req.parcels.map(dhlParcel),
        isCustomsDeclarable: true,
        declaredValue: item.value,
        declaredValueCurrency: item.currency ?? "USD",
        description: item.description,
        incoterm: req.incoterm ?? "DAP",
        unitOfMeasurement: "metric",
        exportDeclaration: {
          lineItems: [
            {
              number: 1,
              description: item.description,
              price: item.value,
              quantity: { value: item.quantity, unitOfMeasurement: "PCS" },
              manufacturerCountry: item.originCountryCode ?? "CN",
              weight: {
                netValue: req.parcels[0]?.weightKg ?? 1,
                grossValue: req.parcels[0]?.weightKg ?? 1,
              },
              commodityCodes: item.hsCode
                ? [
                    { typeCode: "outbound", value: item.hsCode },
                    { typeCode: "inbound", value: item.hsCode },
                  ]
                : undefined,
            },
          ],
          invoice: {
            number: `ZOI3-${Date.now()}`,
            date: datePart(req.shipAt),
          },
          exportReason: "sale",
          exportReasonType: "permanent",
          shipmentType: "commercial",
        },
      },
      outputImageProperties: {
        printerDPI: 300,
        encodingFormat: "pdf",
        imageOptions: [{ typeCode: "label", templateName: "ECOM26_84_001" }],
      },
    });

    const body = asRecord(data);
    const documents = asArray(body.documents).map(asRecord);
    return {
      carrier: "dhl",
      trackingNumber: asString(body.shipmentTrackingNumber) ?? "",
      pickupConfirmationNumber: asString(body.dispatchConfirmationNumber),
      labels: documents.map((document) => ({
        type: asString(document.typeCode) ?? "label",
        format: asString(document.imageFormat) ?? "pdf",
        contentBase64: asString(document.content),
      })),
      raw: data,
    };
  },

  async track(req, cred) {
    const client = createDhlClient(cred);
    const { data } = await client.track(req.trackingNumber);
    const shipment = asRecord(asArray(asRecord(data).shipments)[0]);
    const events = asArray(shipment.events).map((event) => {
      const row = asRecord(event);
      const area = asRecord(row.serviceArea);
      return {
        time: [asString(row.date), asString(row.time)].filter(Boolean).join("T"),
        status: asString(row.typeCode) ?? "",
        description: asString(row.description),
        location: asString(area.description) ?? asString(area.code),
      };
    });

    return {
      carrier: "dhl",
      trackingNumber:
        asString(shipment.shipmentTrackingNumber) ?? req.trackingNumber,
      status: events.at(-1)?.status ?? asString(shipment.status) ?? "unknown",
      events,
      raw: data,
    };
  },

  async cancel(req, cred) {
    const client = createDhlClient(cred);
    const { data } = await client.cancel(req.trackingNumber);
    return { carrier: "dhl", cancelled: true, raw: data };
  },

  async pickup(req, cred) {
    const client = createDhlClient(cred);
    const { data } = await client.pickup({
      plannedPickupDateAndTime: hongKongDateTime(req.readyAt),
      closeTime: req.closeAt.includes(":")
        ? req.closeAt.slice(0, 5)
        : `${req.closeAt.slice(0, 2)}:${req.closeAt.slice(2, 4)}`,
      location: "reception",
      locationType: req.address.residential ? "residence" : "business",
      accounts: [{ typeCode: "shipper", number: cred.accountNumber }],
      specialInstructions: req.instructions
        ? [{ value: req.instructions }]
        : undefined,
      customerDetails: { shipperDetails: dhlParty(req.address) },
    });

    const body = asRecord(data);
    return {
      carrier: "dhl",
      confirmationNumber:
        asString(body.dispatchConfirmationNumber) ??
        asString(body.confirmationNumber) ??
        "",
      raw: data,
    };
  },
};

function dhlAddress(address: Address) {
  return {
    postalCode: address.postalCode,
    cityName: address.city,
    countryCode: address.countryCode,
    provinceCode: address.stateCode,
    addressLine1: address.line1,
    addressLine2: address.line2,
  };
}

function dhlParty(address: Address) {
  return {
    postalAddress: dhlAddress(address),
    contactInformation: {
      companyName: address.company || address.name,
      fullName: address.name,
      phone: address.phone,
      email: address.email,
    },
  };
}

function dhlParcel(parcel: RateRequest["parcels"][number]) {
  return {
    weight: parcel.weightKg,
    dimensions: {
      length: parcel.lengthCm,
      width: parcel.widthCm,
      height: parcel.heightCm,
    },
  };
}