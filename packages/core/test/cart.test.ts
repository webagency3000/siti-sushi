import { describe, expect, it } from "vitest";
import { priceCart, publicProducts, searchProducts, type Category, type Product, type Promotion } from "../src";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const cats: Category[] = [
  { id: id(1), name: "Uramaki", slug: "uramaki", description: null, position: 1, visible: true },
  { id: id(2), name: "Nascosta", slug: "nascosta", description: null, position: 2, visible: false },
];
const prod = (n: number, over: Partial<Product> = {}): Product => ({
  id: id(100 + n),
  code: `D${n}`,
  categoryId: id(1),
  name: `Prodotto demo ${n}`,
  description: null,
  imageUrl: null,
  ingredients: ["riso", "salmone"],
  allergens: [4],
  pieces: 8,
  priceCents: 1000,
  variants: [],
  available: true,
  visible: true,
  takeaway: true,
  isBox: false,
  vegetarian: false,
  spicy: false,
  isDemo: true,
  position: n,
  ...over,
});
const products = [
  prod(1),
  prod(2, { priceCents: 0, variants: [{ id: id(201), name: "8 pezzi", priceCents: 900, available: true }, { id: id(202), name: "16 pezzi", priceCents: 1700, available: false }] }),
  prod(3, { available: false }),
  prod(4, { categoryId: id(2) }),
  prod(5, { name: "Mango roll vegetariano", ingredients: ["mango", "avocado"] }),
];
const settings = { fees: [{ name: "Confezione", amountCents: 50 }], minOrderCents: 1000, maxQuantityPerLine: 20 };
const at = new Date("2026-12-09T12:00:00Z");
const promo = (over: Partial<Promotion>): Promotion => ({ id: id(900), name: "Promo", scope: "order", targetId: null, kind: "percent", value: 10, minSubtotalCents: 0, code: null, startsAt: null, endsAt: null, active: true, label: null, ...over });

describe("priceCart", () => {
  it("prices from the catalog and adds fees", () => {
    const r = priceCart([{ productId: id(101), variantId: null, quantity: 2 }, { productId: id(102), variantId: id(201), quantity: 1 }], products, [], settings, { at });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.totals.subtotalCents).toBe(2900);
    expect(r.totals.totalCents).toBe(2950);
    expect(r.totals.lines[1]?.name).toBe("Prodotto demo 2 (8 pezzi)");
  });
  it("rejects unavailable products, variants and bad quantities", () => {
    const r = priceCart(
      [
        { productId: id(103), variantId: null, quantity: 1 },
        { productId: id(102), variantId: id(202), quantity: 1 },
        { productId: id(102), variantId: null, quantity: 1 },
        { productId: id(101), variantId: null, quantity: 21 },
        { productId: id(999), variantId: null, quantity: 1 },
      ],
      products, [], settings, { at },
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.map((e) => e.type)).toEqual(["unavailable", "bad_variant", "bad_variant", "bad_quantity", "unknown_product"]);
  });
  it("enforces the minimum order", () => {
    const r = priceCart([{ productId: id(102), variantId: id(201), quantity: 1 }], products, [], settings, { at });
    expect(r).toMatchObject({ ok: false, errors: [{ type: "min_order" }] });
    expect(priceCart([], products, [], settings, { at })).toMatchObject({ ok: false, errors: [{ type: "empty" }] });
  });
  it("applies the best line promotion and the best order promotion", () => {
    const promos = [
      promo({ id: id(901), scope: "product", targetId: id(101), kind: "fixed", value: 300 }),
      promo({ id: id(902), scope: "category", targetId: id(1), kind: "percent", value: 10 }),
      promo({ id: id(903), scope: "order", kind: "percent", value: 5, minSubtotalCents: 1500 }),
      promo({ id: id(904), scope: "order", kind: "fixed", value: 1000, code: "BENVENUTO" }),
      promo({ id: id(905), scope: "order", kind: "percent", value: 50, endsAt: "2026-12-01T00:00:00Z" }),
    ];
    const lines = [{ productId: id(101), variantId: null, quantity: 2 }];
    const r = priceCart(lines, products, promos, settings, { at });
    if (!r.ok) throw new Error("expected ok");
    expect(r.totals.lineDiscountCents).toBe(300); // fixed 3€ beats 10% of 20€ (2€)
    expect(r.totals.orderDiscountCents).toBe(85); // 5% of 17€
    const withCode = priceCart(lines, products, promos, settings, { at, code: "benvenuto" });
    if (!withCode.ok) throw new Error("expected ok");
    expect(withCode.totals.orderDiscountCents).toBe(1000);
    expect(withCode.totals.totalCents).toBe(2000 - 300 - 1000 + 50);
    expect(priceCart(lines, products, promos, settings, { at, code: "NOPE" })).toMatchObject({ ok: false, errors: [{ type: "bad_code" }] });
  });
});

describe("catalog", () => {
  it("hides invisible items and demo data in production", () => {
    expect(publicProducts(products, cats, { allowDemo: true }).map((p) => p.code)).toEqual(["D1", "D2", "D3", "D5"]);
    expect(publicProducts(products, cats, { allowDemo: false })).toEqual([]);
  });
  it("searches names, codes and ingredients ignoring accents", () => {
    expect(searchProducts(products, "MANGO avocado").map((p) => p.code)).toEqual(["D5"]);
    expect(searchProducts(products, "d2").map((p) => p.code)).toEqual(["D2"]);
  });
});
