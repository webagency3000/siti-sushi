import { resolveDay, type CalendarConfig, type DayType, type Service } from "./calendar";
import type { ISODate } from "./dates";

export interface ChildBand {
  label: string;
  minAge: number;
  maxAge: number;
  priceCents: number;
}

export interface Supplement {
  name: string;
  priceCents: number;
  /** true = per person, false = per table */
  perPerson: boolean;
  /** Shown but only added when the guest asks for it. */
  optional: boolean;
}

export interface AyceTariff {
  service: Service;
  dayType: DayType;
  adultPriceCents: number | null; // null = not set yet
  childBands: ChildBand[];
  supplements: Supplement[];
  coverChargeCents: number;
  drinksIncluded: boolean;
  dessertIncluded: boolean;
  conditions: string;
  active: boolean;
}

export const SERVICES: Service[] = ["lunch", "dinner"];
export const DAY_TYPES: DayType[] = ["weekday", "holiday"];

export const SERVICE_LABEL: Record<Service, string> = { lunch: "Pranzo", dinner: "Cena" };
export const DAY_TYPE_LABEL: Record<DayType, string> = { weekday: "Feriale", holiday: "Festivo" };
export const DAY_TYPE_HINT: Record<DayType, string> = {
  weekday: "lunedì-venerdì",
  holiday: "sabato, domenica e festività",
};

/** The four tariffs in display order: lunch/weekday, dinner/weekday, lunch/holiday, dinner/holiday. */
export function tariffGrid(tariffs: AyceTariff[]): { service: Service; dayType: DayType; tariff: AyceTariff | undefined }[] {
  const out = [];
  for (const dayType of DAY_TYPES)
    for (const service of SERVICES)
      out.push({ service, dayType, tariff: tariffs.find((t) => t.service === service && t.dayType === dayType && t.active) });
  return out;
}

export function findTariff(tariffs: AyceTariff[], service: Service, dayType: DayType): AyceTariff | undefined {
  return tariffs.find((t) => t.service === service && t.dayType === dayType && t.active);
}

/** Price for a guest of the given age: the child band that contains it, otherwise the adult price. */
export function priceForAge(t: AyceTariff, age: number | null): { label: string; priceCents: number } | null {
  if (age !== null) {
    const band = t.childBands.find((b) => age >= b.minAge && age <= b.maxAge);
    if (band) return { label: band.label, priceCents: band.priceCents };
  }
  if (t.adultPriceCents === null) return null;
  return { label: "Adulto", priceCents: t.adultPriceCents };
}

export interface AyceQuoteInput {
  date: ISODate;
  service: Service;
  adults: number;
  childAges: number[];
  /** Names of optional supplements the table asked for. */
  supplements?: string[];
}

export interface QuoteLine {
  label: string;
  quantity: number;
  unitCents: number;
  totalCents: number;
}

export type AyceQuote =
  | { ok: true; dayType: DayType; dayLabels: string[]; lines: QuoteLine[]; totalCents: number; tariff: AyceTariff }
  | { ok: false; reason: "closed" | "service_closed" | "no_tariff" | "price_missing"; dayLabels: string[] };

/** What a table pays for All You Can Eat on a given date and service. */
export function quoteAyce(input: AyceQuoteInput, tariffs: AyceTariff[], cal: CalendarConfig): AyceQuote {
  const day = resolveDay(input.date, cal);
  if (day.closed) return { ok: false, reason: "closed", dayLabels: day.labels };
  if (!day.services.some((s) => s.service === input.service))
    return { ok: false, reason: "service_closed", dayLabels: day.labels };
  const tariff = findTariff(tariffs, input.service, day.dayType);
  if (!tariff) return { ok: false, reason: "no_tariff", dayLabels: day.labels };

  const groups = new Map<string, QuoteLine>();
  const add = (label: string, unit: number, qty = 1) => {
    const key = `${label}|${unit}`;
    const g = groups.get(key) ?? { label, quantity: 0, unitCents: unit, totalCents: 0 };
    g.quantity += qty;
    g.totalCents = g.quantity * g.unitCents;
    groups.set(key, g);
  };

  const guests: (number | null)[] = [...Array(input.adults).fill(null), ...input.childAges];
  for (const age of guests) {
    const p = priceForAge(tariff, age);
    if (!p) return { ok: false, reason: "price_missing", dayLabels: day.labels };
    add(p.label, p.priceCents);
  }
  const people = guests.length;
  if (tariff.coverChargeCents > 0) add("Coperto", tariff.coverChargeCents, people);
  for (const s of tariff.supplements) {
    if (s.optional && !input.supplements?.includes(s.name)) continue;
    add(s.name, s.priceCents, s.perPerson ? people : 1);
  }
  const lines = [...groups.values()];
  return {
    ok: true,
    dayType: day.dayType,
    dayLabels: day.labels,
    lines,
    totalCents: lines.reduce((a, l) => a + l.totalCents, 0),
    tariff,
  };
}

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(cents / 100);
}
