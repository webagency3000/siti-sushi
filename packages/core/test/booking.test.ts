import { describe, expect, it } from "vitest";
import { availableSlots, canGuestCancel, checkBooking, peakCovers, type ExistingBooking } from "../src";
import { booking, cal } from "./fixtures";

const now = { date: "2026-12-09", time: "10:00" };
const b = (time: string, partySize: number, status: ExistingBooking["status"] = "confirmed"): ExistingBooking => ({ date: "2026-12-10", time, partySize, status, durationMin: 90 });

describe("booking slots", () => {
  it("offers slots inside opening hours up to the last seating", () => {
    const slots = availableSlots("2026-12-10", 2, cal, booking, [], now);
    expect(slots.map((s) => s.time)).toEqual(["11:30", "12:00", "12:30", "13:00", "13:30", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"]);
    expect(slots.every((s) => s.available && s.remaining === 20)).toBe(true);
  });
  it("no slots on Tuesday or beyond the booking window", () => {
    expect(availableSlots("2026-12-15", 2, cal, booking, [], now)).toEqual([]);
    expect(availableSlots("2027-03-01", 2, cal, booking, [], now)).toEqual([]);
    expect(availableSlots("2026-12-08", 2, cal, booking, [], now)).toEqual([]); // past
  });
  it("hides slots that start too soon today", () => {
    const slots = availableSlots("2026-12-09", 2, cal, booking, [], { date: "2026-12-09", time: "12:10" });
    expect(slots[0]?.time).toBe("13:30");
  });
  it("counts the peak of overlapping tables", () => {
    const existing = [b("19:00", 8), b("19:30", 6), b("20:30", 10)];
    // 19:00 window [19:00, 20:30): 8 + 6 = 14 at 19:30
    expect(peakCovers(existing, "2026-12-10", "19:00", 90)).toBe(14);
    // 20:00 window [20:00, 21:30): at 20:00 → 6 (19:30 one); at 20:30 → 10 (19:30 ended at 21:00? no, 19:30+90=21:00 so 6+10=16)
    expect(peakCovers(existing, "2026-12-10", "20:00", 90)).toBe(16);
    // cancelled bookings free their seats
    expect(peakCovers([b("19:00", 8, "cancelled")], "2026-12-10", "19:00", 90)).toBe(0);
  });
  it("marks slots full when the party does not fit", () => {
    const existing = [b("19:00", 12), b("19:30", 6)];
    const slots = availableSlots("2026-12-10", 4, cal, booking, existing, now);
    expect(slots.find((s) => s.time === "19:00")).toMatchObject({ remaining: 2, available: false });
    expect(slots.find((s) => s.time === "21:00")).toMatchObject({ remaining: 20, available: true });
  });
});

describe("checkBooking", () => {
  const req = { date: "2026-12-10", time: "20:00", partySize: 4 };
  it("accepts a valid booking", () => expect(checkBooking(req, cal, booking, [], now)).toBeNull());
  it("rejects each rule", () => {
    expect(checkBooking({ ...req, partySize: 11 }, cal, booking, [], now)).toBe("party_size");
    expect(checkBooking({ ...req, date: "2026-12-15" }, cal, booking, [], now)).toBe("closed");
    expect(checkBooking({ ...req, time: "16:00" }, cal, booking, [], now)).toBe("invalid_time");
    expect(checkBooking({ ...req, time: "20:10" }, cal, booking, [], now)).toBe("invalid_time");
    expect(checkBooking({ ...req, time: "22:00" }, cal, booking, [], now)).toBe("invalid_time");
    expect(checkBooking({ ...req, date: "2026-12-09", time: "10:30" }, cal, booking, [], now)).toBe("invalid_time");
    expect(checkBooking({ ...req, date: "2026-12-09", time: "11:30" }, cal, booking, [], { date: "2026-12-09", time: "11:00" })).toBe("too_late");
    expect(checkBooking(req, cal, booking, [b("19:30", 17)], now)).toBe("full");
    expect(checkBooking(req, cal, { ...booking, enabled: false }, [], now)).toBe("disabled");
  });
});

describe("guest cancellation", () => {
  it("allowed until the cutoff", () => {
    const bk = { date: "2026-12-09", time: "20:00", status: "confirmed" as const };
    expect(canGuestCancel(bk, { date: "2026-12-09", time: "18:00" }, booking)).toBe(true);
    expect(canGuestCancel(bk, { date: "2026-12-09", time: "18:01" }, booking)).toBe(false);
    expect(canGuestCancel({ ...bk, status: "cancelled" }, now, booking)).toBe(false);
  });
});
