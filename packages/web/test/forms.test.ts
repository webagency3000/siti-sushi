import { describe, expect, it } from "vitest";
import { centsOrNull, isoToZoned, rows, slugify, zonedToISO } from "../admin/forms";
import { parseMenu } from "../admin/menu-import";

describe("admin form helpers", () => {
  it("reads Italian prices", () => {
    expect(centsOrNull("12,50")).toBe(1250);
    expect(centsOrNull("€ 9")).toBe(900);
    expect(centsOrNull("")).toBeNull();
    expect(() => centsOrNull("abc")).toThrow();
  });
  it("converts Rome local time both ways, across DST", () => {
    expect(zonedToISO("2026-12-24T19:00")).toBe("2026-12-24T18:00:00.000Z");
    expect(zonedToISO("2026-07-01T19:00")).toBe("2026-07-01T17:00:00.000Z");
    expect(isoToZoned("2026-07-01T17:00:00.000Z")).toBe("2026-07-01T19:00");
  });
  it("slugs and rows", () => {
    expect(slugify("Nigiri & Sashimi più")).toBe("nigiri-sashimi-piu");
    expect(rows("a | 1\n\n b|2 ")).toEqual([["a", "1"], ["b", "2"]]);
  });
});

describe("menu import", () => {
  it("parses the Excel CSV format", () => {
    const items = parseMenu("codice;nome;categoria;descrizione;prezzo;pezzi;ingredienti;allergeni;box;vegetariano\nU01;Uramaki salmone;Uramaki;Salmone e avocado;9,50;8;riso, salmone, avocado;4,11,99;no;no\nB1;Box mista;Sushi box;;25;24;;;si;");
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ code: "U01", price_cents: 950, pieces: 8, allergens: [4, 11], ingredients: ["riso", "salmone", "avocado"], is_box: false });
    expect(items[1]).toMatchObject({ code: "B1", is_box: true, description: null });
  });
  it("rejects incomplete rows", () => {
    expect(() => parseMenu("X;;Cat;;5")).toThrow(/obbligatori/);
    expect(() => parseMenu("X;Nome;Cat;;")).toThrow(/prezzo/);
  });
});
