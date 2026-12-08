"use client";

import Link from "next/link";
import { formatEuro } from "@sushi/core";
import { useCart } from "@sushi/web/client/cart";

export function CartView() {
  const { lines, ready, subtotalCents, setQuantity, setNotes, remove } = useCart();
  if (!ready) return null;
  if (!lines.length)
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-16 md:px-8">
        <p className="display mb-8 text-5xl text-concrete">Vuoto.</p>
        <Link href="/asporto" className="btn btn-ink">Vai al menu asporto →</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 md:px-8">
      <ul className="divide-y-2 divide-ink border-y-2 border-ink">
        {lines.map((l) => (
          <li key={l.key} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
            <div>
              <div className="display-cond text-3xl">{l.name}</div>
              <div className="text-sm text-concrete">{formatEuro(l.unitCents)} cad.</div>
              <input aria-label={`Note per ${l.name}`} placeholder="Nota (es. senza sesamo)" defaultValue={l.notes ?? ""} onBlur={(e) => setNotes(l.key, e.target.value)} maxLength={200} className="field mt-2 py-2 text-sm" />
            </div>
            <div className="flex items-center gap-1">
              <button aria-label="Diminuisci" onClick={() => setQuantity(l.key, l.quantity - 1)} className="h-11 w-11 border-2 border-ink text-xl font-black hover:bg-ink hover:text-ice">−</button>
              <span className="w-10 text-center font-bold" aria-live="polite">{l.quantity}</span>
              <button aria-label="Aumenta" onClick={() => setQuantity(l.key, l.quantity + 1)} className="h-11 w-11 border-2 border-ink text-xl font-black hover:bg-ink hover:text-ice">+</button>
            </div>
            <div className="flex items-center gap-3 sm:justify-end">
              <span className="w-24 text-right font-mono text-lg">{formatEuro(l.unitCents * l.quantity)}</span>
              <button onClick={() => remove(l.key)} className="text-sm underline">Rimuovi</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="display text-4xl">{formatEuro(subtotalCents)}</div>
          <div className="text-sm text-concrete">Sconti e costi aggiuntivi sono calcolati al checkout.</div>
        </div>
        <Link href="/checkout" className="btn btn-red text-xl hover:!border-ink hover:!bg-ink hover:!text-ice">Procedi all'ordine</Link>
      </div>
    </div>
  );
}
