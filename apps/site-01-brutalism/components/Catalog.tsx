"use client";

import { useMemo, useState } from "react";
import { searchProducts, type Category, type Product } from "@sushi/core";
import { ProductCardClient } from "./ProductCardClient";

/** Category filter and search over the products the server already allowed. */
export function Catalog({ products, categories, orderable, badges, initialSlug }: { products: Product[]; categories: Category[]; orderable: boolean; badges: Record<string, string>; initialSlug?: string }) {
  const [cat, setCat] = useState<string>(categories.find((c) => c.slug === initialSlug)?.id ?? "");
  const [q, setQ] = useState("");
  const list = useMemo(() => searchProducts(products.filter((p) => !cat || p.categoryId === cat), q), [products, cat, q]);
  const used = categories.filter((c) => products.some((p) => p.categoryId === c.id));
  return (
    <div className="mx-auto max-w-[1600px] px-4 pt-10 md:px-8">
      <div className="sticky top-16 z-30 -mx-4 mb-10 flex flex-col gap-3 border-b-2 border-ink bg-ice px-4 py-3 md:-mx-8 md:px-8 lg:flex-row lg:items-center">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca piatto, codice, ingrediente" aria-label="Cerca nel menu" className="field min-w-0 lg:max-w-sm" />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Categorie">
          <button onClick={() => setCat("")} aria-pressed={!cat} className={`label shrink-0 border-2 border-ink px-3 py-2 transition-colors hover:bg-ink hover:text-ice ${!cat ? "bg-ink text-ice" : ""}`}>Tutto</button>
          {used.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id} className={`label shrink-0 whitespace-nowrap border-2 border-ink px-3 py-2 transition-colors hover:bg-ink hover:text-ice ${cat === c.id ? "bg-blood border-blood text-ice" : ""}`}>{c.name}</button>
          ))}
        </div>
      </div>
      {used.filter((c) => !cat || c.id === cat).map((c) => {
        const items = list.filter((p) => p.categoryId === c.id);
        if (!items.length) return null;
        return (
          <section key={c.id} className="mb-20" aria-labelledby={`c-${c.id}`}>
            <h2 id={`c-${c.id}`} className="display mb-6 flex items-baseline gap-4 border-b-2 border-ink pb-3 text-[clamp(2.4rem,6vw,5.5rem)]"><span className="label text-blood">{String(used.indexOf(c) + 1).padStart(2, "0")}</span>{c.name}</h2>
            {c.description && <p className="mb-4 text-concrete">{c.description}</p>}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => <ProductCardClient key={p.id} p={p} orderable={orderable} badge={badges[p.id] ?? badges[p.categoryId] ?? null} />)}
            </div>
          </section>
        );
      })}
      {!list.length && <p className="display py-20 text-center text-4xl text-concrete">Nessun piatto trovato.</p>}
    </div>
  );
}
