import { describe, expect, it } from "vitest";
import { checkPickup, pickupSlots } from "../src";
import { cal, pickup } from "./fixtures";

describe("pickup slots", () => {
  const now = { date: "2026-12-09", time: "18:40" };
  it("follows opening hours and preparation time", () => {
    const slots = pickupSlots("2026-12-09", cal, pickup, {}, now);
    expect(slots[0]?.time).toBe("19:15");
    expect(slots.at(-1)?.time).toBe("22:15");
  });
  it("respects kitchen capacity per slot", () => {
    const slots = pickupSlots("2026-12-09", cal, pickup, { "19:30": 3, "19:45": 2 }, now);
    expect(slots.find((s) => s.time === "19:30")).toMatchObject({ available: false, remaining: 0 });
    expect(slots.find((s) => s.time === "19:45")).toMatchObject({ available: true, remaining: 1 });
    expect(checkPickup("2026-12-09", "19:30", cal, pickup, { "19:30": 3 }, now)).toBe("full");
  });
  it("no pickup on closed days, too far ahead, or outside hours", () => {
    expect(pickupSlots("2026-12-15", cal, pickup, {}, now)).toEqual([]);
    expect(pickupSlots("2026-12-12", cal, pickup, {}, now)).toEqual([]);
    expect(checkPickup("2026-12-10", "16:00", cal, pickup, {}, now)).toBe("invalid_slot");
    expect(checkPickup("2026-12-10", "12:00", cal, pickup, {}, now)).toBeNull();
    expect(checkPickup("2026-12-10", "12:00", cal, { ...pickup, enabled: false }, {}, now)).toBe("disabled");
  });
});
