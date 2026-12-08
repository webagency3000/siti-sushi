import { isISODate, weekday, type HHMM, type ISODate } from "./dates";
import { italianHolidays } from "./holidays";

export type Service = "lunch" | "dinner";
export type DayType = "weekday" | "holiday";

export interface ServiceHours {
  service: Service;
  opens: HHMM;
  closes: HHMM;
}

export interface OpeningSlot extends ServiceHours {
  /** 0 = Sunday ... 6 = Saturday */
  weekday: number;
}

/**
 * An exception on the calendar, for one day or a period.
 * - closed: the restaurant is closed (overrides everything else).
 * - dayType: forces weekday or holiday pricing (null = normal rules).
 * - hours: replaces the normal opening hours (null = normal hours).
 */
export interface CalendarException {
  startDate: ISODate;
  endDate: ISODate;
  label: string;
  closed: boolean;
  dayType: DayType | null;
  hours: ServiceHours[] | null;
}

export interface CalendarConfig {
  openingHours: OpeningSlot[];
  /** Saturday and Sunday use holiday prices. Default true. */
  weekendIsHoliday?: boolean;
  /** Italian national holidays use holiday prices. Default true. */
  nationalHolidays?: boolean;
  includeSanFrancesco?: boolean;
  exceptions: CalendarException[];
}

export interface ResolvedDay {
  date: ISODate;
  closed: boolean;
  dayType: DayType;
  /** Why the day is what it is, for display ("Natale", "Chiusura settimanale"...). */
  labels: string[];
  services: ServiceHours[];
}

const holidayCache = new Map<string, Map<ISODate, string>>();

function nationalHolidayName(date: ISODate, includeSanFrancesco: boolean): string | undefined {
  const year = Number(date.slice(0, 4));
  const key = `${year}:${includeSanFrancesco}`;
  let map = holidayCache.get(key);
  if (!map) {
    map = new Map(italianHolidays(year, { includeSanFrancesco }).map((h) => [h.date, h.name]));
    holidayCache.set(key, map);
  }
  return map.get(date);
}

/** Exceptions covering the date; shorter periods are more specific and win. */
function exceptionsFor(date: ISODate, exceptions: CalendarException[]): CalendarException[] {
  return exceptions
    .filter((e) => e.startDate <= date && date <= e.endDate)
    .sort((a, b) => spanDays(a) - spanDays(b));
}

function spanDays(e: CalendarException): number {
  return Date.parse(e.endDate) - Date.parse(e.startDate);
}

export function resolveDay(date: ISODate, cfg: CalendarConfig): ResolvedDay {
  if (!isISODate(date)) throw new Error(`Data non valida: ${date}`);
  const wd = weekday(date);
  const labels: string[] = [];

  let dayType: DayType = "weekday";
  if ((cfg.weekendIsHoliday ?? true) && (wd === 0 || wd === 6)) dayType = "holiday";
  const national = (cfg.nationalHolidays ?? true) ? nationalHolidayName(date, cfg.includeSanFrancesco ?? true) : undefined;
  if (national) {
    dayType = "holiday";
    labels.push(national);
  }

  let services: ServiceHours[] = cfg.openingHours
    .filter((h) => h.weekday === wd)
    .map(({ service, opens, closes }) => ({ service, opens, closes }));
  let closed = services.length === 0;
  if (closed) labels.push("Chiusura settimanale");

  // Apply from least to most specific so the most specific wins.
  const exc = exceptionsFor(date, cfg.exceptions).reverse();
  for (const e of exc) {
    if (e.dayType) dayType = e.dayType;
    if (e.hours) {
      services = e.hours.map((h) => ({ ...h }));
      closed = services.length === 0;
    }
    if (e.label) labels.push(e.label);
  }
  if (exc.some((e) => e.closed)) closed = true;
  if (closed) services = [];

  services.sort((a, b) => a.opens.localeCompare(b.opens));
  return { date, closed, dayType, labels, services };
}

export function serviceHours(day: ResolvedDay, service: Service): ServiceHours | undefined {
  return day.services.find((s) => s.service === service);
}
