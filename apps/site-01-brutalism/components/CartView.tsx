"use client";

import Link from "next/link";
import { formatEuro } from "@sushi/core";
import { useCart } from "@sushi/web/client/cart";

export function CartView() {
  const { lines, ready, subtotalCents, setQuantity, setNotes, remove } = useCart();
  if (!ready) return null;
  if (!lines.length)
    return (
      <div className="mx-auto max-w-6xl px-4">
        <p className="mb-6 text-lg">Il carrello è vuoto.</p>
        <Link href="/asporto" className="bg-ink px-6 py-3 font-black uppercase text-ice">Vai al menu asporto</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-4xl px-4">
      <ul className="divide-y-2 divide-ink border-y-2 border-ink">
        {lines.map((l) => (
          <li key={l.key} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
            <div>
              <div className="font-black uppercase">{l.name}</div>
              <div className="text-sm text-concrete">{formatEuro(l.unitCents)} cad.</div>
              <input aria-label={`Note per ${l.name}`} placeholder="Nota (es. senza sesamo)" defaultValue={l.notes ?? ""} onBlur={(e) => setNotes(l.key, e.target.value)} maxLength={200} className="mt-2 w-full border border-concrete bg-ice px-2 py-1 text-sm" />
            </div>
            <div className="flex items-center gap-1">
              <button aria-label="Diminuisci" onClick={() => setQuantity(l.key, l.quantity - 1)} className="h-9 w-9 border-2 border-ink font-black">−</button>
              <span className="w-10 text-center font-bold" aria-live="polite">{l.quantity}</span>
              <button aria-label="Aumenta" onClick={() => setQuantity(l.key, l.quantity + 1)} className="h-9 w-9 border-2 border-ink font-black">+</button>
            </div>
            <div className="flex items-center gap-3 sm:justify-end">
              <span className="w-24 text-right font-black">{formatEuro(l.unitCents * l.quantity)}</span>
              <button onClick={() => remove(l.key)} className="text-sm underline">Rimuovi</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-2xl font-black">Subtotale {formatEuro(subtotalCents)}</div>
          <div className="text-sm text-concrete">Sconti e costi aggiuntivi sono calcolati al checkout.</div>
        </div>
        <Link href="/checkout" className="bg-blood px-8 py-4 text-xl font-black uppercase text-ice">Procedi all'ordine</Link>
      </div>
    </div>
  );
}
