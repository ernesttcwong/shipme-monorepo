import type { Address, Commodity, Money, Parcel } from "./types";

export function streetLines(address: Address) {
  return [address.line1, address.line2].filter(
    (line): line is string => Boolean(line && line.trim()),
  );
}

export function totalWeightKg(parcels: Parcel[]) {
  return parcels.reduce((sum, parcel) => sum + parcel.weightKg, 0);
}

export function firstCommodity(
  contents: Commodity[] | undefined,
  declaredValue?: Money,
): Commodity {
  if (contents?.[0]) return contents[0];
  return {
    description: "Merchandise",
    quantity: 1,
    value: declaredValue?.amount ?? 50,
    currency: declaredValue?.currency ?? "USD",
    originCountryCode: "CN",
  };
}

export function datePart(value?: string) {
  if (value && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  return hongKongParts(value).date;
}

export function hongKongDateTime(value?: string) {
  const { date, time } = hongKongParts(value);
  return `${date}T${time} GMT+08:00`;
}

export function compactDate(value?: string) {
  return datePart(value).replaceAll("-", "");
}

export function compactTime(value: string) {
  if (/^\d{4}$/.test(value)) return value;
  const match = value.match(/T(\d{2}):(\d{2})/);
  if (match) return `${match[1]}${match[2]}`;
  return hongKongParts(value).time.replaceAll(":", "").slice(0, 4);
}

export function clockTime(value: string) {
  if (/^\d{2}:\d{2}/.test(value)) return value.slice(0, 5);
  if (/^\d{4}$/.test(value)) return `${value.slice(0, 2)}:${value.slice(2)}`;
  return hongKongParts(value).time.slice(0, 5);
}

function hongKongParts(value?: string) {
  const date = value ? new Date(value) : new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}:${get("second")}`,
  };
}
