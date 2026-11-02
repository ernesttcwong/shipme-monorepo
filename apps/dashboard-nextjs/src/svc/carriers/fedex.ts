import { asArray, asNumber, asRecord, asString } from "@/integration/carrier-http";
import { createFedexClient } from "@/integration/fedex/client";
import type {
  Address,
  OrderResult,
  CancelResult,
  Carrier,
  PickupResult,
  RateQuote,
  RateRequest,
} from "./types";
import { clockTime, datePart, firstCommodity, streetLines } from "./map";

const DEFAULT_SERVICE = "FEDEX_INTERNATIONAL_PRIORITY";

export const fedexCarrier: Carrier = {
  id: "fedex",

  async rate(req, cred) {
    const client = createFedexClient(cred);
    const { data } = await client.rate({
      accountNumber: { value: cred.accountNumber },
      rateRequestControlParameters: { returnTransitTimes: true },
      requestedShipment: {
        shipper: { address: fedexAddress(req.from) },
        recipient: { address: fedexAddress(req.to) },
        shipDateStamp: datePart(req.shipAt),
        pickupType: "USE_SCHEDULED_PICKUP",
        packagingType: "YOUR_PACKAGING",
        serviceType: req.service,
        rateRequestType: ["ACCOUNT", "LIST"],
        requestedPackageLineItems: req.parcels.map(fedexParcel),
      },
    });

    const replies = asArray(
      asRecord(asRecord(data).output).rateReplyDetails,
    );
    return replies.flatMap((reply): RateQuote[] => {
      const row = asRecord(reply);
      const details = asArray(row.ratedShipmentDetails).map(asRecord);
      const account =
        details.find((detail) => detail.rateType === "ACCOUNT") ?? details[0];
      const amount = asNumber(account?.totalNetCharge);
      const currency = asString(account?.currency);
      const service = asString(row.serviceType);
      if (amount == null || !currency || !service) return [];
      return [
        {
          carrier: "fedex",
          service,
          serviceName: asString(row.serviceName),
          total: { amount, currency },
          raw: reply,
        },
      ];
    });
  },

  async order(req, cred): Promise<OrderResult> {
    const client = createFedexClient(cred);
    const item = firstCommodity(req.contents, req.declaredValue);
    const { data } = await client.order({
      labelResponseOptions: "LABEL",
      accountNumber: { value: cred.accountNumber },
      requestedShipment: {
        shipDatestamp: datePart(req.shipAt),
        pickupType: "USE_SCHEDULED_PICKUP",
        serviceType: req.service || DEFAULT_SERVICE,
        packagingType: "YOUR_PACKAGING",
        shipper: fedexParty(req.from),
        recipients: [fedexParty(req.to)],
        shippingChargesPayment: { paymentType: "SENDER" },
        labelSpecification: {
          labelFormatType: "COMMON2D",
          imageType: "PDF",
          labelStockType: "PAPER_4X6",
        },
        customsClearanceDetail: {
          dutiesPayment: { paymentType: "RECIPIENT" },
          commodities: [
            {
              description: item.description,
              quantity: item.quantity,
              quantityUnits: "PCS",
              weight: {
                units: "KG",
                value: req.parcels[0]?.weightKg ?? 1,
              },
              customsValue: {
                amount: item.value,
                currency: item.currency ?? "USD",
              },
              countryOfManufacture: item.originCountryCode ?? "CN",
              harmonizedCode: item.hsCode,
            },
          ],
        },
        requestedPackageLineItems: req.parcels.map(fedexParcel),
      },
    });

    const shipment = asRecord(
      asArray(asRecord(asRecord(data).output).transactionShipments)[0],
    );
    const piece = asRecord(asArray(shipment.pieceResponses)[0]);
    const document = asRecord(asArray(piece.packageDocuments)[0]);

    return {
      carrier: "fedex",
      trackingNumber:
        asString(shipment.masterTrackingNumber) ??
        asString(piece.trackingNumber) ??
        "",
      labels: document.url || document.encodedLabel
        ? [
            {
              type: asString(document.contentType) ?? "label",
              format: asString(document.docType) ?? "PDF",
              contentBase64: asString(document.encodedLabel),
            },
          ]
        : [],
      raw: data,
    };
  },

  async track(req, cred) {
    const client = createFedexClient(cred);
    const { data } = await client.track({
      includeDetailedScans: true,
      trackingInfo: [
        { trackingNumberInfo: { trackingNumber: req.trackingNumber } },
      ],
    });

    const result = asRecord(
      asArray(
        asRecord(
          asArray(asRecord(asRecord(data).output).completeTrackResults)[0],
        ).trackResults,
      )[0],
    );
    const latest = asRecord(result.latestStatusDetail);
    const events = asArray(result.scanEvents).map((event) => {
      const row = asRecord(event);
      const location = asRecord(row.scanLocation);
      return {
        time: asString(row.date),
        status: asString(row.eventType) ?? "",
        description: asString(row.eventDescription),
        location: [asString(location.city), asString(location.countryCode)]
          .filter(Boolean)
          .join(", "),
      };
    });

    return {
      carrier: "fedex",
      trackingNumber: req.trackingNumber,
      status:
        asString(latest.code) ??
        asString(latest.statusByLocale) ??
        events[0]?.status ??
        "unknown",
      events,
      raw: data,
    };
  },

  async cancel(req, cred): Promise<CancelResult> {
    const client = createFedexClient(cred);
    const { data } = await client.cancel({
      accountNumber: { value: cred.accountNumber },
      deletionControl: "DELETE_ALL_PACKAGES",
      senderCountryCode: req.senderCountryCode ?? "HK",
      trackingNumber: req.trackingNumber,
    });
    const cancelled = asRecord(asRecord(data).output).cancelledShipment;
    return {
      carrier: "fedex",
      cancelled: cancelled === true || cancelled === "true",
      raw: data,
    };
  },

  async pickup(req, cred): Promise<PickupResult> {
    const client = createFedexClient(cred);
    const { data } = await client.pickup({
      associatedAccountNumber: { value: cred.accountNumber },
      originDetail: {
        pickupLocation: {
          contact: {
            companyName: req.address.company || req.address.name,
            personName: req.address.name,
            phoneNumber: req.address.phone,
          },
          address: fedexAddress(req.address),
        },
        readyDateTimestamp: req.readyAt,
        customerCloseTime: `${clockTime(req.closeAt)}:00`,
        pickupDateType: "SAME_DAY",
      },
      totalWeight: { units: "KG", value: req.totalWeightKg },
      packageCount: req.pieces.reduce((sum, piece) => sum + piece.quantity, 0),
      carrierCode: "FDXE",
      remarks: req.instructions,
    });

    const output = asRecord(asRecord(data).output);
    return {
      carrier: "fedex",
      confirmationNumber:
        asString(output.pickupConfirmationCode) ??
        asString(output.location) ??
        "",
      raw: data,
    };
  },
};

function fedexAddress(address: Address) {
  return {
    streetLines: streetLines(address),
    city: address.city,
    stateOrProvinceCode: address.stateCode,
    postalCode: address.postalCode,
    countryCode: address.countryCode,
    residential: Boolean(address.residential),
  };
}

function fedexParty(address: Address) {
  return {
    address: fedexAddress(address),
    contact: {
      personName: address.name,
      phoneNumber: address.phone ?? "",
      companyName: address.company || address.name,
      emailAddress: address.email,
    },
  };
}

function fedexParcel(parcel: RateRequest["parcels"][number]) {
  return {
    weight: { units: "KG", value: parcel.weightKg },
    dimensions: {
      length: parcel.lengthCm,
      width: parcel.widthCm,
      height: parcel.heightCm,
      units: "CM",
    },
  };
}
