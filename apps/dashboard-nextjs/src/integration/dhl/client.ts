import { carrierFetch } from "@/integration/carrier-http";
import type { CarrierCredential } from "@/svc/carriers/types";

export function createDhlClient(cred: CarrierCredential) {
  const baseUrl = cred.baseUrl.replace(/\/$/, "");
  const headers = {
    Authorization:
      "Basic " +
      Buffer.from(`${cred.username}:${cred.password}`).toString("base64"),
    "Message-Reference": `zoi3-${Date.now()}`,
  };

  return {
    rate(body: unknown) {
      return carrierFetch({
        carrier: "dhl",
        url: `${baseUrl}/rates`,
        method: "POST",
        headers,
        body,
      });
    },
    order(body: unknown) {
      return carrierFetch({
        carrier: "dhl",
        url: `${baseUrl}/shipments`,
        method: "POST",
        headers,
        body,
      });
    },
    track(trackingNumber: string) {
      const query = new URLSearchParams({
        shipmentTrackingNumber: trackingNumber,
      });
      return carrierFetch({
        carrier: "dhl",
        url: `${baseUrl}/tracking?${query}`,
        method: "GET",
        headers,
      });
    },
    cancel(trackingNumber: string) {
      return carrierFetch({
        carrier: "dhl",
        url: `${baseUrl}/shipments/${encodeURIComponent(trackingNumber)}`,
        method: "DELETE",
        headers,
      });
    },
    pickup(body: unknown) {
      return carrierFetch({
        carrier: "dhl",
        url: `${baseUrl}/pickups`,
        method: "POST",
        headers,
        body,
      });
    },
  };
}
