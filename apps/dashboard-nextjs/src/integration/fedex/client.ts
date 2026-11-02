import {
  asNumber,
  asRecord,
  asString,
  carrierFetch,
  createTokenCache,
} from "@/integration/carrier-http";
import type { CarrierCredential } from "@/svc/carriers/types";

const tokenCache = createTokenCache();

export function createFedexClient(cred: CarrierCredential) {
  const baseUrl = cred.baseUrl.replace(/\/$/, "");

  async function headers(kind: "general" | "track" = "general") {
    const token = await getAccessToken(cred, baseUrl, kind);
    return {
      Authorization: `Bearer ${token}`,
      "x-locale": "en_US",
    };
  }

  return {
    async rate(body: unknown) {
      return carrierFetch({
        carrier: "fedex",
        url: `${baseUrl}/rate/v1/rates/quotes`,
        method: "POST",
        headers: await headers(),
        body,
      });
    },
    async order(body: unknown) {
      return carrierFetch({
        carrier: "fedex",
        url: `${baseUrl}/ship/v1/shipments`,
        method: "POST",
        headers: await headers(),
        body,
      });
    },
    async track(body: unknown) {
      return carrierFetch({
        carrier: "fedex",
        url: `${baseUrl}/track/v1/trackingnumbers`,
        method: "POST",
        headers: await headers("track"),
        body,
      });
    },
    async cancel(body: unknown) {
      return carrierFetch({
        carrier: "fedex",
        url: `${baseUrl}/ship/v1/shipments/cancel`,
        method: "PUT",
        headers: await headers(),
        body,
      });
    },
    async pickup(body: unknown) {
      return carrierFetch({
        carrier: "fedex",
        url: `${baseUrl}/pickup/v1/pickups`,
        method: "POST",
        headers: await headers(),
        body,
      });
    },
  };
}

async function getAccessToken(
  cred: CarrierCredential,
  baseUrl: string,
  kind: "general" | "track",
) {
  const clientId =
    kind === "track" && cred.trackClientId ? cred.trackClientId : cred.clientId;
  const clientSecret =
    kind === "track" && cred.trackClientSecret
      ? cred.trackClientSecret
      : cred.clientSecret;
  const cacheKey = `fedex:${kind}:${clientId}`;
  const cached = tokenCache.get(cacheKey);
  if (cached) return cached;

  const response = await carrierFetch({
    carrier: "fedex",
    url: `${baseUrl}/oauth/token`,
    method: "POST",
    form: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId ?? "",
      client_secret: clientSecret ?? "",
    }),
  });

  const data = asRecord(response.data);
  const token = asString(data.access_token);
  if (!token) {
    throw new Error("FedEx OAuth response did not include access_token");
  }

  tokenCache.set(cacheKey, token, asNumber(data.expires_in) ?? 3600);
  return token;
}
