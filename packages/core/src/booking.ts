import { resolveDay, type CalendarConfig, type Service } from "./calendar";
import { addDays, fromMinutes, minutesBetween, toMinutes, type HHMM, type ISODate } from "./dates";

export interface BookingSettings {
  enabled: boolean;
  /** Minutes between bookable start times (e.g. 15). */
  slotIntervalMin: number;
  /** How long a table stays occupied (e.g. 90). */
  turnDurationMin: number;
  /** Maximum guests seated at the same moment. */
  maxConcurrentCovers: number;
  /** Largest party bookable online; bigger groups are asked to call. */
  maxPartySize: number;
  /** Bookings must be made at least this many minutes ahead. */
  minAdvanceMin: number;
  /** How far ahead the calendar opens. */
  maxAdvanceDays: number;
  /** Last start time = closing time minus this. */
  lastSeatingBeforeCloseMin: number;
  /** Guests can cancel online until this many hours before. */
  cancelCutoffHours: number;
}

export type BookingStatus = "confirmed" | "cancelled" | "no_show" | "completed";

export interface ExistingBooking {
  date: ISODate;
  time: HHMM;
  partySize: number;
  status: BookingStatus;
  /** Duration stored with the booking, so later setting changes don't move old bookings. */
  durationMin: number;
}

export interface Slot {
  time: HHMM;
  service: Service;
  /** Seats still free over the whole turn starting at this time. */
  remaining: number;
  available: boolean;
}

export interface Now {
  date: ISODate;
  time: HHMM;
}

const occupies = (b: ExistingBooking) => b.status === "confirmed" || b.status === "completed";

/**
 * Peak number of guests seated at any moment of [start, start + duration).
 * Occupancy only rises at booking start times, so checking the window start
 * and every booking start inside the window is enough.
 */
export function peakCovers(bookings: ExistingBooking[], date: ISODate, start: HHMM, durationMin: number): number {
  const s = toMinutes(start);
  const e = s + durationMin;
  const active = bookings
    .filter((b) => b.date === date && occupies(b))
    .map((b) => ({ s: toMinutes(b.time), e: toMinutes(b.time) + b.durationMin, n: b.partySize }));
  const points = [s, ...active.filter((b) => b.s > s && b.s < e).map((b) => b.s)];
  let peak = 0;
  for (const p of points) {
    const at = active.filter((b) => b.s <= p && p < b.e).reduce((a, b) => a + b.n, 0);
    peak = Math.max(peak, at);
  }
  return peak;
}

export function candidateTimes(date: ISODate, cal: CalendarConfig, st: BookingSettings): { time: HHMM; service: Service }[] {
  const day = resolveDay(date, cal);
  if (day.closed) return [];
  const out: { time: HHMM; service: Service }[] = [];
  for (const svc of day.services) {
    const last = toMinutes(svc.closes) - st.lastSeatingBeforeCloseMin;
    for (let m = toMinutes(svc.opens); m <= last; m += st.slotIntervalMin) out.push({ time: fromMinutes(m), service: svc.service });
  }
  return out;
}

export function isDateBookable(date: ISODate, now: Now, st: BookingSettings): boolean {
  return date >= now.date && date <= addDays(now.date, st.maxAdvanceDays);
}

export function availableSlots(
  date: ISODate,
  partySize: number,
  cal: CalendarConfig,
  st: BookingSettings,
  existing: ExistingBooking[],
  now: Now,
): Slot[] {
  if (!st.enabled || !isDateBookable(date, now, st)) return [];
  return candidateTimes(date, cal, st)
    .filter((c) => minutesBetween(date, c.time, now.date, now.time) >= st.minAdvanceMin)
    .map((c) => {
      const remaining = Math.max(0, st.maxConcurrentCovers - peakCovers(existing, date, c.time, st.turnDurationMin));
      return { ...c, remaining, available: partySize <= remaining && partySize <= st.maxPartySize };
    });
}

export type BookingError =
  | "disabled"
  | "party_size"
  | "date_out_of_range"
  | "closed"
  | "invalid_time"
  | "too_late"
  | "full";

/** Server-side check before a booking is written. The database repeats the capacity check under a lock. */
export function checkBooking(
  req: { date: ISODate; time: HHMM; partySize: number },
  cal: CalendarConfig,
  st: BookingSettings,
  existing: ExistingBooking[],
  now: Now,
): BookingError | null {
  if (!st.enabled) return "disabled";
  if (req.partySize < 1 || req.partySize > st.maxPartySize) return "party_size";
  if (!isDateBookable(req.date, now, st)) return "date_out_of_range";
  const day = resolveDay(req.date, cal);
  if (day.closed) return "closed";
  if (!candidateTimes(req.date, cal, st).some((c) => c.time === req.time)) return "invalid_time";
  if (minutesBetween(req.date, req.time, now.date, now.time) < st.minAdvanceMin) return "too_late";
  const peak = peakCovers(existing, req.date, req.time, st.turnDurationMin);
  if (peak + req.partySize > st.maxConcurrentCovers) return "full";
  return null;
}

export function canGuestCancel(b: { date: ISODate; time: HHMM; status: BookingStatus }, now: Now, st: BookingSettings): boolean {
  if (b.status !== "confirmed") return false;
  return minutesBetween(b.date, b.time, now.date, now.time) >= st.cancelCutoffHours * 60;
}

export const BOOKING_ERROR_MESSAGE: Record<BookingError, string> = {
  disabled: "Le prenotazioni online sono momentaneamente sospese. Chiamaci per prenotare.",
  party_size: "Per questo numero di persone contattaci telefonicamente.",
  date_out_of_range: "La data scelta non è prenotabile online.",
  closed: "Il ristorante è chiuso nella data scelta.",
  invalid_time: "L'orario scelto non è disponibile.",
  too_late: "È troppo tardi per prenotare online questo orario. Chiamaci.",
  full: "Siamo al completo per questo orario. Prova un altro orario.",
};
