import { AppError } from "@/utils/common/app-error";
import type { CarrierCredential, CarrierId } from "./types";

const DEFAULT_BASE_URL: Record<CarrierId, string> = {
  dhl: "https://express.api.dhl.com/mydhlapi/test",
  ups: "https://wwwcie.ups.com",
  fedex: "https://apis-sandbox.fedex.com",
};

export function credentialFromEnv(carrier: CarrierId): CarrierCredential {
  switch (carrier) {
    case "dhl":
      return {
        accountNumber: requireEnv("DHL_ACCOUNT_NUMBER"),
        username: requireEnv("DHL_USERNAME"),
        password: requireEnv("DHL_PASSWORD"),
        baseUrl: process.env.DHL_BASE_URL || DEFAULT_BASE_URL.dhl,
      };
    case "ups":
      return {
        accountNumber: requireEnv("UPS_ACCOUNT_NUMBER"),
        clientId: requireEnv("UPS_CLIENT_ID"),
        clientSecret: requireEnv("UPS_CLIENT_SECRET"),
        baseUrl: process.env.UPS_BASE_URL || DEFAULT_BASE_URL.ups,
      };
    case "fedex":
      return {
        accountNumber: requireEnv("FEDEX_ACCOUNT_NUMBER"),
        clientId: requireEnv("FEDEX_CLIENT_ID"),
        clientSecret: requireEnv("FEDEX_CLIENT_SECRET"),
        trackClientId: process.env.FEDEX_TRACK_CLIENT_ID,
        trackClientSecret: process.env.FEDEX_TRACK_CLIENT_SECRET,
        baseUrl: process.env.FEDEX_BASE_URL || DEFAULT_BASE_URL.fedex,
      };
  }
}

export function credentialStatus(carrier: CarrierId) {
  const missing = missingEnv(carrier);
  return {
    configured: missing.length === 0,
    missing,
    baseUrl: process.env[baseUrlEnv(carrier)] || DEFAULT_BASE_URL[carrier],
  };
}

function missingEnv(carrier: CarrierId): string[] {
  const names =
    carrier === "dhl"
      ? ["DHL_ACCOUNT_NUMBER", "DHL_USERNAME", "DHL_PASSWORD"]
      : carrier === "ups"
        ? ["UPS_ACCOUNT_NUMBER", "UPS_CLIENT_ID", "UPS_CLIENT_SECRET"]
        : ["FEDEX_ACCOUNT_NUMBER", "FEDEX_CLIENT_ID", "FEDEX_CLIENT_SECRET"];

  return names.filter((name) => !process.env[name]);
}

function baseUrlEnv(carrier: CarrierId) {
  if (carrier === "dhl") return "DHL_BASE_URL";
  if (carrier === "ups") return "UPS_BASE_URL";
  return "FEDEX_BASE_URL";
}

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new AppError(
      503,
      "SERVICE_NOT_CONFIGURED",
      `Missing required environment variable: ${name}`,
    );
  }
  return value;
}
