import { formatEuro, type ISODate } from "@sushi/core";

export const euro = formatEuro;

export function longDate(d: ISODate): string {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  return new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, day)),
  );
}

export function fullAddress(r: { addressLine: string; postalCode: string; city: string; province: string }): string {
  return [r.addressLine, [r.postalCode, r.city, r.province ? `(${r.province})` : ""].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}
