import { allergenLabel, formatEuro, type Product } from "@sushi/core";
import { AddToCart } from "./AddToCart";

export function ProductCard({ p, orderable, badge }: { p: Product; orderable: boolean; badge?: string | null }) {
  const from = p.variants.length ? Math.min(...p.variants.map((v) => v.priceCents)) : p.priceCents;
  return (
    <article className="group flex flex-col border-2 border-ink bg-ice transition-shadow duration-150 hover:shadow-[10px_10px_0_var(--color-blood)]" aria-labelledby={`p-${p.id}`}>
      {p.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <div className="overflow-hidden border-b-2 border-ink"><img src={p.imageUrl} alt={p.name} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
      ) : (
        <div className="label flex aspect-[4/3] items-end border-b-2 border-ink bg-[repeating-linear-gradient(135deg,#e9e9e6_0_12px,#f4f4f2_12px_24px)] p-3 text-concrete">Foto in arrivo</div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 id={`p-${p.id}`} className="display-cond text-3xl">{p.name}</h3>
          <span className="shrink-0 font-mono text-lg font-medium">{p.variants.length ? `da ${formatEuro(from)}` : formatEuro(p.priceCents)}</span>
        </div>
        <div className="label flex flex-wrap gap-x-2 gap-y-1">
          <span className="text-concrete">{p.code}</span>
          {p.pieces && <span>· {p.pieces} pz</span>}
          {p.vegetarian && <span className="text-green-800">· Vegetariano</span>}
          {p.spicy && <span className="text-blood">· Piccante</span>}
          {p.isDemo && <span className="bg-blood px-1 text-ice">Demo</span>}
          {badge && <span className="bg-ink px-1 text-ice">{badge}</span>}
          {!p.available && <span className="bg-concrete px-1 text-ice">Esaurito</span>}
        </div>
        {p.description && <p className="text-sm text-ink/80">{p.description}</p>}
        {p.ingredients.length > 0 && <p className="text-xs text-concrete">Ingredienti: {p.ingredients.join(", ")}</p>}
        {p.allergens.length > 0 && <p className="text-xs text-concrete">Allergeni: {p.allergens.map(allergenLabel).join(", ")}</p>}
        {orderable && p.takeaway && p.available && <div className="mt-auto pt-2"><AddToCart p={p} /></div>}
      </div>
    </article>
  );
}
