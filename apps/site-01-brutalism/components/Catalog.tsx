"use client";

import { useMemo, useState } from "react";
import { searchProducts, type Category, type Product } from "@sushi/core";
import { ProductCardClient } from "./ProductCardClient";

/** Category filter and search over the products the server already allowed. */
export function Catalog({ products, categories, orderable, badges }: { products: Product[]; categories: Category[]; orderable: boolean; badges: Record<string, string> }) {
  const [cat, setCat] = useState<string>("");
  const [q, setQ] = useState("");
  const list = useMemo(() => searchProducts(products.filter((p) => !cat || p.categoryId === cat), q), [products, cat, q]);
  const used = categories.filter((c) => products.some((p) => p.categoryId === c.id));
  return (
    <div className="mx-auto max-w-6xl px-4">
      <div className="sticky top-14 z-30 -mx-4 mb-6 flex flex-wrap gap-2 bg-ice px-4 py-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca piatto, codice, ingrediente" aria-label="Cerca nel menu" className="min-w-0 flex-1 border-2 border-ink bg-ice px-3 py-2" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categorie">
          <button onClick={() => setCat("")} aria-pressed={!cat} className={`border-2 border-ink px-3 py-2 text-sm font-bold uppercase ${!cat ? "bg-ink text-ice" : ""}`}>Tutto</button>
          {used.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id} className={`border-2 border-ink px-3 py-2 text-sm font-bold uppercase ${cat === c.id ? "bg-ink text-ice" : ""}`}>{c.name}</button>
          ))}
        </div>
      </div>
      {used.filter((c) => !cat || c.id === cat).map((c) => {
        const items = list.filter((p) => p.categoryId === c.id);
        if (!items.length) return null;
        return (
          <section key={c.id} className="mb-12" aria-labelledby={`c-${c.id}`}>
            <h2 id={`c-${c.id}`} className="mb-4 text-3xl font-black uppercase">{c.name}</h2>
            {c.description && <p className="mb-4 text-concrete">{c.description}</p>}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => <ProductCardClient key={p.id} p={p} orderable={orderable} badge={badges[p.id] ?? badges[p.categoryId] ?? null} />)}
            </div>
          </section>
        );
      })}
      {!list.length && <p className="py-12 text-center text-concrete">Nessun piatto trovato.</p>}
    </div>
  );
}
