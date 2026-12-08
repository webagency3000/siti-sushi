import { resolveDay, type CalendarConfig, type Service } from "./calendar";
import { addDays, fromMinutes, minutesBetween, toMinutes, type HHMM, type ISODate } from "./dates";
import type { Now } from "./booking";

export interface PickupSettings {
  enabled: boolean;
  slotIntervalMin: number;
  /** Minimum minutes between ordering and pickup. */
  prepMinutes: number;
  /** Orders the kitchen can prepare for the same slot. */
  maxOrdersPerSlot: number;
  /** Orders can be placed for today and up to this many days ahead. */
  maxAdvanceDays: number;
  /** First pickup this many minutes after the service opens. */
  firstPickupAfterOpenMin: number;
  /** Last pickup this many minutes before the service closes. */
  lastPickupBeforeCloseMin: number;
}

export interface PickupSlot {
  time: HHMM;
  service: Service;
  remaining: number;
  available: boolean;
}

/** Active orders per pickup time on one date, e.g. { "19:30": 3 }. */
export type SlotLoad = Record<HHMM, number>;

export function pickupSlots(date: ISODate, cal: CalendarConfig, st: PickupSettings, load: SlotLoad, now: Now): PickupSlot[] {
  if (!st.enabled) return [];
  if (date < now.date || date > addDays(now.date, st.maxAdvanceDays)) return [];
  const day = resolveDay(date, cal);
  if (day.closed) return [];
  const out: PickupSlot[] = [];
  for (const svc of day.services) {
    const first = toMinutes(svc.opens) + st.firstPickupAfterOpenMin;
    const last = toMinutes(svc.closes) - st.lastPickupBeforeCloseMin;
    for (let m = first; m <= last; m += st.slotIntervalMin) {
      const time = fromMinutes(m);
      if (minutesBetween(date, time, now.date, now.time) < st.prepMinutes) continue;
      const remaining = Math.max(0, st.maxOrdersPerSlot - (load[time] ?? 0));
      out.push({ time, service: svc.service, remaining, available: remaining > 0 });
    }
  }
  return out;
}

export function checkPickup(date: ISODate, time: HHMM, cal: CalendarConfig, st: PickupSettings, load: SlotLoad, now: Now): "disabled" | "invalid_slot" | "full" | null {
  if (!st.enabled) return "disabled";
  const slot = pickupSlots(date, cal, st, load, now).find((s) => s.time === time);
  if (!slot) return "invalid_slot";
  if (!slot.available) return "full";
  return null;
}
