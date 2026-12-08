/**
 * Date helpers that work on plain local strings in the restaurant's time zone.
 * A date is "YYYY-MM-DD", a time is "HH:MM". No Date objects leak out, so the
 * server's own time zone never changes a result.
 */

export type ISODate = string; // YYYY-MM-DD
export type HHMM = string; // HH:MM

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isISODate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isHHMM(v: string): boolean {
  return TIME_RE.test(v);
}

export function toMinutes(t: HHMM): number {
  const [h, m] = t.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

export function fromMinutes(min: number): HHMM {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function toUTC(d: ISODate): Date {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, day));
}

function fromUTC(dt: Date): ISODate {
  return dt.toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(d: ISODate): number {
  return toUTC(d).getUTCDay();
}

export function addDays(d: ISODate, n: number): ISODate {
  const dt = toUTC(d);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fromUTC(dt);
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 86_400_000);
}

export function makeDate(y: number, m: number, d: number): ISODate {
  return fromUTC(new Date(Date.UTC(y, m - 1, d)));
}

/** Current date and time in the given IANA zone (default Europe/Rome). */
export function nowIn(timeZone = "Europe/Rome", at: Date = new Date()): { date: ISODate; time: HHMM; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  const time = `${get("hour")}:${get("minute")}`;
  return { date, time, minutes: toMinutes(time) };
}

/** Absolute minutes between two local (date, time) pairs: a - b. */
export function minutesBetween(aDate: ISODate, aTime: HHMM, bDate: ISODate, bTime: HHMM): number {
  return diffDays(aDate, bDate) * 1440 + toMinutes(aTime) - toMinutes(bTime);
}
