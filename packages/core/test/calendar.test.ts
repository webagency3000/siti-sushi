import { describe, expect, it } from "vitest";
import { easterSunday, italianHolidays, resolveDay, weekday, addDays, nowIn } from "../src";
import { cal } from "./fixtures";

describe("dates and holidays", () => {
  it("computes Easter", () => {
    expect(easterSunday(2025)).toBe("2025-04-20");
    expect(easterSunday(2026)).toBe("2026-04-05");
    expect(easterSunday(2027)).toBe("2027-03-28");
    expect(easterSunday(2038)).toBe("2038-04-25");
  });
  it("lists Italian holidays with Easter Monday and San Francesco from 2026", () => {
    const h2026 = italianHolidays(2026).map((h) => h.date);
    expect(h2026).toContain("2026-04-06");
    expect(h2026).toContain("2026-10-04");
    expect(h2026).toHaveLength(13);
    expect(italianHolidays(2025).map((h) => h.date)).not.toContain("2025-10-04");
    expect(italianHolidays(2026, { includeSanFrancesco: false })).toHaveLength(12);
  });
  it("handles weekdays and month/year boundaries", () => {
    expect(weekday("2026-12-08")).toBe(2); // Tuesday
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("reads the current time in Rome regardless of server zone", () => {
    expect(nowIn("Europe/Rome", new Date("2026-07-01T22:30:00Z"))).toMatchObject({ date: "2026-07-02", time: "00:30" });
    expect(nowIn("Europe/Rome", new Date("2026-12-31T23:10:00Z"))).toMatchObject({ date: "2027-01-01", time: "00:10" });
  });
});

describe("resolveDay", () => {
  it("Monday to Friday are weekday prices", () => {
    const d = resolveDay("2026-12-09", cal); // Wednesday
    expect(d).toMatchObject({ closed: false, dayType: "weekday" });
    expect(d.services.map((s) => s.service)).toEqual(["lunch", "dinner"]);
  });
  it("Saturday and Sunday are holiday prices", () => {
    expect(resolveDay("2026-12-12", cal).dayType).toBe("holiday");
    expect(resolveDay("2026-12-13", cal).dayType).toBe("holiday");
  });
  it("national holidays on a weekday are holiday prices", () => {
    const d = resolveDay("2026-12-25", cal); // Friday
    expect(d.dayType).toBe("holiday");
    expect(d.labels).toContain("Natale");
    expect(resolveDay("2026-04-06", cal).dayType).toBe("holiday"); // Easter Monday
  });
  it("Tuesday is the weekly closing day, even on a holiday", () => {
    const d = resolveDay("2026-12-08", cal); // Immacolata, Tuesday
    expect(d.closed).toBe(true);
    expect(d.services).toEqual([]);
  });
  it("national holidays can be switched off", () => {
    expect(resolveDay("2026-12-25", { ...cal, nationalHolidays: false }).dayType).toBe("weekday");
  });
  it("exceptions close days, force prices and change hours", () => {
    const c = {
      ...cal,
      exceptions: [
        { startDate: "2027-08-09", endDate: "2027-08-22", label: "Ferie estive", closed: true, dayType: null, hours: null },
        { startDate: "2027-02-14", endDate: "2027-02-14", label: "San Valentino", closed: false, dayType: "holiday" as const, hours: [{ service: "dinner" as const, opens: "19:00", closes: "23:30" }] },
        { startDate: "2027-01-02", endDate: "2027-01-02", label: "Prezzo feriale", closed: false, dayType: "weekday" as const, hours: null },
        { startDate: "2026-12-08", endDate: "2026-12-08", label: "Apertura straordinaria", closed: false, dayType: null, hours: [{ service: "dinner" as const, opens: "18:30", closes: "22:30" }] },
      ],
    };
    expect(resolveDay("2027-08-15", c).closed).toBe(true);
    const valentine = resolveDay("2027-02-14", c);
    expect(valentine).toMatchObject({ closed: false, dayType: "holiday", services: [{ service: "dinner", opens: "19:00", closes: "23:30" }] });
    expect(resolveDay("2027-01-02", c).dayType).toBe("weekday"); // a Saturday
    const special = resolveDay("2026-12-08", c);
    expect(special.closed).toBe(false);
    expect(special.dayType).toBe("holiday");
  });
  it("a short exception wins over a longer period", () => {
    const c = {
      ...cal,
      exceptions: [
        { startDate: "2027-07-01", endDate: "2027-07-31", label: "Estate", closed: false, dayType: null, hours: [{ service: "dinner" as const, opens: "18:30", closes: "23:00" }] },
        { startDate: "2027-07-10", endDate: "2027-07-10", label: "Evento", closed: false, dayType: null, hours: [{ service: "dinner" as const, opens: "20:00", closes: "23:30" }] },
      ],
    };
    expect(resolveDay("2027-07-10", c).services[0]?.opens).toBe("20:00");
    expect(resolveDay("2027-07-11", c).services[0]?.opens).toBe("18:30");
  });
  it("rejects invalid dates", () => {
    expect(() => resolveDay("2026-02-30", cal)).toThrow();
  });
});
