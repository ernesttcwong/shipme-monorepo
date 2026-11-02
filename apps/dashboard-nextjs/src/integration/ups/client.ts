import {
  asNumber,
  asRecord,
  asString,
  carrierFetch,
  createTokenCache,
} from "@/integration/carrier-http";
import type { CarrierCredential } from "@/svc/carriers/types";

const API_VERSION = "v2409";
const tokenCache = createTokenCache();

export function createUpsClient(cred: CarrierCredential) {
  const baseUrl = cred.baseUrl.replace(/\/$/, "");

  async function headers() {
    const token = await getAccessToken(cred, baseUrl);
    return {
      Authorization: `Bearer ${token}`,
      transId: `${Date.now()}`,
      transactionSrc: "zoi3",
    };
  }

  return {
    async rate(body: unknown, shop: boolean) {
      const path = shop ? "Shop" : "Rate";
      return carrierFetch({
        carrier: "ups",
        url: `${baseUrl}/api/rating/${API_VERSION}/${path}`,
        method: "POST",
        headers: await headers(),
        body,
      });
    },
    async order(body: unknown) {
      return carrierFetch({
        carrier: "ups",
        url: `${baseUrl}/api/shipments/${API_VERSION}/ship`,
        method: "POST",
        headers: await headers(),
        body,
      });
    },
    async track(trackingNumber: string) {
      return carrierFetch({
        carrier: "ups",
        url: `${baseUrl}/api/track/v1/details/${encodeURIComponent(trackingNumber)}`,
        method: "GET",
        headers: await headers(),
      });
    },
    async cancel(trackingNumber: string) {
      return carrierFetch({
        carrier: "ups",
        url: `${baseUrl}/api/shipments/${API_VERSION}/void/cancel/${encodeURIComponent(trackingNumber)}`,
        method: "DELETE",
        headers: await headers(),
      });
    },
    async pickup(body: unknown) {
      return carrierFetch({
        carrier: "ups",
        url: `${baseUrl}/api/pickupcreation/${API_VERSION}/pickup`,
        method: "POST",
        headers: await headers(),
        body,
      });
    },
  };
}

async function getAccessToken(cred: CarrierCredential, baseUrl: string) {
  const cacheKey = `ups:${cred.clientId}`;
  const cached = tokenCache.get(cacheKey);
  if (cached) return cached;

  const response = await carrierFetch({
    carrier: "ups",
    url: `${baseUrl}/security/v1/oauth/token`,
    method: "POST",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(`${cred.clientId}:${cred.clientSecret}`).toString("base64"),
    },
    form: new URLSearchParams({ grant_type: "client_credentials" }),
  });

  const data = asRecord(response.data);
  const token = asString(data.access_token);
  if (!token) {
    throw new Error("UPS OAuth response did not include access_token");
  }

  tokenCache.set(cacheKey, token, asNumber(data.expires_in) ?? 3600);
  return token;
}
