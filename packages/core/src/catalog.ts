export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  position: number;
  visible: boolean;
}

export interface Variant {
  id: string;
  name: string;
  /** Full price of this variant, not a difference. */
  priceCents: number;
  available: boolean;
}

export interface Product {
  id: string;
  code: string;
  categoryId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  ingredients: string[];
  allergens: number[];
  pieces: number | null;
  priceCents: number;
  variants: Variant[];
  available: boolean;
  visible: boolean;
  /** Can be ordered for takeaway. */
  takeaway: boolean;
  /** Sushi box / speciality, shown on its own page. */
  isBox: boolean;
  vegetarian: boolean;
  spicy: boolean;
  /** Demo data used only during development. Never published as real. */
  isDemo: boolean;
  position: number;
}

export type PromotionScope = "order" | "category" | "product";

export interface Promotion {
  id: string;
  name: string;
  scope: PromotionScope;
  targetId: string | null;
  kind: "percent" | "fixed";
  /** Percent (0-100) or cents. */
  value: number;
  minSubtotalCents: number;
  code: string | null;
  startsAt: string | null; // ISO timestamp
  endsAt: string | null;
  active: boolean;
  /** Shown as a badge on products it applies to. */
  label: string | null;
}

export function promotionLive(p: Promotion, at: Date): boolean {
  if (!p.active) return false;
  if (p.startsAt && at < new Date(p.startsAt)) return false;
  if (p.endsAt && at > new Date(p.endsAt)) return false;
  return true;
}

/** Products a guest may see: visible product in a visible category, and not demo data in production. */
export function publicProducts(products: Product[], categories: Category[], opts: { allowDemo: boolean }): Product[] {
  const visibleCats = new Set(categories.filter((c) => c.visible).map((c) => c.id));
  return products
    .filter((p) => p.visible && visibleCats.has(p.categoryId) && (opts.allowDemo || !p.isDemo))
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name, "it"));
}

export function searchProducts(products: Product[], q: string): Product[] {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return products;
  return products.filter((p) => {
    const hay = norm([p.name, p.code, p.description ?? "", ...p.ingredients].join(" "));
    return terms.every((t) => hay.includes(t));
  });
}
