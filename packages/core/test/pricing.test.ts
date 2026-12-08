import { describe, expect, it } from "vitest";
import { quoteAyce, tariffGrid, formatEuro } from "../src";
import { cal, tariffs } from "./fixtures";

describe("AYCE pricing", () => {
  it("shows the four tariffs in a fixed order", () => {
    expect(tariffGrid(tariffs).map((g) => `${g.service}/${g.dayType}`)).toEqual(["lunch/weekday", "dinner/weekday", "lunch/holiday", "dinner/holiday"]);
  });
  it("weekday lunch for 2 adults and a 6-year-old, with cover", () => {
    const q = quoteAyce({ date: "2026-12-09", service: "lunch", adults: 2, childAges: [6] }, tariffs, cal);
    expect(q.ok).toBe(true);
    if (!q.ok) return;
    expect(q.dayType).toBe("weekday");
    // 2×15 + 7.50 + 3×1.50 cover
    expect(q.totalCents).toBe(3000 + 750 + 450);
  });
  it("uses holiday prices on Saturday and on Christmas", () => {
    const sat = quoteAyce({ date: "2026-12-12", service: "dinner", adults: 1, childAges: [] }, tariffs, cal);
    const xmas = quoteAyce({ date: "2026-12-25", service: "dinner", adults: 1, childAges: [] }, tariffs, cal);
    expect(sat.ok && sat.totalCents).toBe(2800 + 150);
    expect(xmas.ok && xmas.totalCents).toBe(2800 + 150);
  });
  it("children under 4 are free, 11+ pay adult price", () => {
    const q = quoteAyce({ date: "2026-12-09", service: "dinner", adults: 0, childAges: [2, 11] }, tariffs, cal);
    expect(q.ok && q.lines.find((l) => l.label === "Adulto")?.quantity).toBe(1);
    expect(q.ok && q.totalCents).toBe(0 + 2500 + 300);
  });
  it("optional supplements only when asked", () => {
    const q = quoteAyce({ date: "2026-12-09", service: "dinner", adults: 2, childAges: [], supplements: ["Dessert"] }, tariffs, cal);
    expect(q.ok && q.totalCents).toBe(5000 + 300 + 600);
  });
  it("refuses closed days, missing tariffs and missing prices", () => {
    expect(quoteAyce({ date: "2026-12-08", service: "lunch", adults: 1, childAges: [] }, tariffs, cal)).toMatchObject({ ok: false, reason: "closed" });
    expect(quoteAyce({ date: "2026-12-09", service: "lunch", adults: 1, childAges: [] }, tariffs.slice(1), cal)).toMatchObject({ ok: false, reason: "no_tariff" });
    const unset = tariffs.map((t) => ({ ...t, adultPriceCents: null }));
    expect(quoteAyce({ date: "2026-12-09", service: "lunch", adults: 1, childAges: [] }, unset, cal)).toMatchObject({ ok: false, reason: "price_missing" });
  });
  it("formats euro the Italian way", () => {
    expect(formatEuro(2850).replace(/\s/g, " ")).toBe("28,50 €");
  });
});
