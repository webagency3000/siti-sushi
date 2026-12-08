import { publicProducts, promotionLive, type Product } from "@sushi/core";
import type { SiteData } from "@sushi/web/server/data";

/** Products a visitor may see (RLS already filtered; this also sorts and applies demo rules). */
export function visibleProducts(d: SiteData): Product[] {
  return publicProducts(d.products, d.categories, { allowDemo: d.settings.showDemoData });
}

/** Badges for automatic product/category promotions, keyed by product or category id. */
export function promoBadges(d: SiteData): Record<string, string> {
  const out: Record<string, string> = {};
  const now = new Date();
  for (const p of d.promotions) if (p.label && p.targetId && promotionLive(p, now)) out[p.targetId] = p.label;
  return out;
}
