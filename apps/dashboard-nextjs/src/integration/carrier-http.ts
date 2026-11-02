export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export class CarrierHttpError extends Error {
  constructor(
    public readonly carrier: string,
    public readonly status: number,
    public readonly body: unknown,
    message: string,
  ) {
    super(message);
    this.name = "CarrierHttpError";
  }
}

export type TokenCache = {
  get(key: string): string | null;
  set(key: string, token: string, expiresInSec: number): void;
};

export function createTokenCache(): TokenCache {
  const tokens = new Map<string, { token: string; expiresAt: number }>();

  return {
    get(key) {
      const cached = tokens.get(key);
      if (!cached || cached.expiresAt <= Date.now()) return null;
      return cached.token;
    },
    set(key, token, expiresInSec) {
      const skewSec = Math.min(60, Math.max(expiresInSec - 1, 0));
      tokens.set(key, {
        token,
        expiresAt: Date.now() + (expiresInSec - skewSec) * 1000,
      });
    },
  };
}

export async function carrierFetch(params: {
  carrier: string;
  url: string;
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
  form?: URLSearchParams;
}): Promise<{ status: number; data: unknown }> {
  const headers: Record<string, string> = { ...params.headers };
  let body: string | undefined;

  if (params.form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = params.form.toString();
  } else if (params.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(params.body);
  }

  const response = await fetch(params.url, {
    method: params.method ?? "GET",
    headers,
    body,
  });

  const text = await response.text();
  let data: unknown = text;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  } else {
    data = null;
  }

  if (!response.ok) {
    throw new CarrierHttpError(
      params.carrier,
      response.status,
      data,
      providerMessage(data) || `${params.carrier} HTTP ${response.status}`,
    );
  }

  return { status: response.status, data };
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

export function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function providerMessage(body: unknown): string | undefined {
  const record = asRecord(body);
  const detail = asString(record.detail) || asString(record.message);
  if (detail) return detail;

  const errors = asArray(record.errors);
  const firstError = asRecord(errors[0]);
  const errorMessage = asString(firstError.message) || asString(firstError.msg);
  if (errorMessage) return errorMessage;

  const reasons = asArray(record.reasons);
  const firstReason = asRecord(reasons[0]);
  return asString(firstReason.msg);
}
