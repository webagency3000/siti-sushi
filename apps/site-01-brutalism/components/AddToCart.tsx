"use client";

import { useState } from "react";
import { formatEuro, type Product } from "@sushi/core";
import { useCart } from "@sushi/web/client/cart";

export function AddToCart({ p }: { p: Product }) {
  const { add } = useCart();
  const variants = p.variants.filter((v) => v.available);
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === variantId);
  if (p.variants.length && !variants.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {variants.length > 0 && (
        <select aria-label={`Variante di ${p.name}`} value={variantId ?? ""} onChange={(e) => setVariantId(e.target.value)} className="border-2 border-ink bg-ice px-2 py-2 text-sm">
          {variants.map((x) => <option key={x.id} value={x.id}>{x.name} · {formatEuro(x.priceCents)}</option>)}
        </select>
      )}
      <input aria-label="Quantità" type="number" min={1} max={30} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-16 border-2 border-ink bg-ice px-2 py-2 text-sm" />
      <button
        onClick={() => {
          add({ productId: p.id, variantId: v?.id ?? null, name: v ? `${p.name} (${v.name})` : p.name, unitCents: v?.priceCents ?? p.priceCents }, qty);
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
        className="label flex-1 bg-ink px-4 py-3 text-ice transition-colors hover:bg-blood"
      >
        {added ? "Aggiunto ✓" : "Aggiungi"}
      </button>
      <span role="status" className="sr-only">{added ? `${p.name} aggiunto al carrello` : ""}</span>
    </div>
  );
}
