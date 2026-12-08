import { promotionLive, type Product, type Promotion } from "./catalog";

export interface CartLineInput {
  productId: string;
  variantId: string | null;
  quantity: number;
  notes?: string;
}

export interface Fee {
  name: string;
  amountCents: number;
}

export interface OrderSettings {
  fees: Fee[];
  minOrderCents: number;
  maxQuantityPerLine: number;
}

export interface PricedLine {
  productId: string;
  variantId: string | null;
  code: string;
  name: string;
  quantity: number;
  unitCents: number;
  discountCents: number;
  totalCents: number;
  notes?: string;
}

export type CartError =
  | { type: "empty" }
  | { type: "unknown_product"; productId: string }
  | { type: "unavailable"; name: string }
  | { type: "bad_quantity"; name: string }
  | { type: "bad_variant"; name: string }
  | { type: "min_order"; minOrderCents: number }
  | { type: "bad_code" };

export interface CartTotals {
  lines: PricedLine[];
  subtotalCents: number;
  lineDiscountCents: number;
  orderDiscountCents: number;
  orderPromotion: Promotion | null;
  fees: Fee[];
  feesCents: number;
  totalCents: number;
}

function discountFor(p: Promotion, amountCents: number): number {
  const d = p.kind === "percent" ? Math.round((amountCents * Math.min(100, Math.max(0, p.value))) / 100) : p.value;
  return Math.min(amountCents, Math.max(0, d));
}

/**
 * Prices a cart from the database's catalog, never from prices sent by the
 * browser. Each line gets its best product or category promotion; then the
 * best order promotion (automatic, or the one matching the code) applies.
 */
export function priceCart(
  input: CartLineInput[],
  products: Product[],
  promotions: Promotion[],
  settings: OrderSettings,
  opts: { at: Date; code?: string | null },
): { ok: true; totals: CartTotals } | { ok: false; errors: CartError[] } {
  const errors: CartError[] = [];
  if (!input.length) return { ok: false, errors: [{ type: "empty" }] };
  const live = promotions.filter((p) => promotionLive(p, opts.at));
  const code = opts.code?.trim().toUpperCase() || null;
  if (code && !live.some((p) => p.code?.toUpperCase() === code)) errors.push({ type: "bad_code" });

  const lines: PricedLine[] = [];
  for (const l of input) {
    const p = products.find((x) => x.id === l.productId);
    if (!p) {
      errors.push({ type: "unknown_product", productId: l.productId });
      continue;
    }
    if (!p.visible || !p.available || !p.takeaway) {
      errors.push({ type: "unavailable", name: p.name });
      continue;
    }
    if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > settings.maxQuantityPerLine) {
      errors.push({ type: "bad_quantity", name: p.name });
      continue;
    }
    let unit = p.priceCents;
    let name = p.name;
    if (l.variantId) {
      const v = p.variants.find((x) => x.id === l.variantId);
      if (!v || !v.available) {
        errors.push({ type: "bad_variant", name: p.name });
        continue;
      }
      unit = v.priceCents;
      name = `${p.name} (${v.name})`;
    } else if (p.variants.length) {
      // Products with variants must be ordered as one of them.
      errors.push({ type: "bad_variant", name: p.name });
      continue;
    }
    const gross = unit * l.quantity;
    const best = live
      .filter((pr) => !pr.code && ((pr.scope === "product" && pr.targetId === p.id) || (pr.scope === "category" && pr.targetId === p.categoryId)))
      .reduce((max, pr) => Math.max(max, discountFor(pr, gross)), 0);
    lines.push({ productId: p.id, variantId: l.variantId, code: p.code, name, quantity: l.quantity, unitCents: unit, discountCents: best, totalCents: gross - best, notes: l.notes });
  }
  if (errors.length) return { ok: false, errors };

  const subtotal = lines.reduce((a, l) => a + l.unitCents * l.quantity, 0);
  const lineDiscount = lines.reduce((a, l) => a + l.discountCents, 0);
  const afterLines = subtotal - lineDiscount;
  if (afterLines < settings.minOrderCents) return { ok: false, errors: [{ type: "min_order", minOrderCents: settings.minOrderCents }] };

  let orderPromotion: Promotion | null = null;
  let orderDiscount = 0;
  for (const pr of live) {
    if (pr.scope !== "order" || afterLines < pr.minSubtotalCents) continue;
    if (pr.code && pr.code.toUpperCase() !== code) continue;
    const d = discountFor(pr, afterLines);
    if (d > orderDiscount) {
      orderDiscount = d;
      orderPromotion = pr;
    }
  }
  const feesCents = settings.fees.reduce((a, f) => a + f.amountCents, 0);
  return {
    ok: true,
    totals: {
      lines,
      subtotalCents: subtotal,
      lineDiscountCents: lineDiscount,
      orderDiscountCents: orderDiscount,
      orderPromotion,
      fees: settings.fees,
      feesCents,
      totalCents: afterLines - orderDiscount + feesCents,
    },
  };
}
