"use client";

import { useState } from "react";
import Link from "next/link";
import { formatEuro, type Fee } from "@sushi/core";
import { useCart } from "@sushi/web/client/cart";
import { postOrder, usePickupSlots } from "@sushi/web/client/api";

export function CheckoutForm({ minDate, maxDate, payOnline, payAtPickup, fees }: { minDate: string; maxDate: string; payOnline: boolean; payAtPickup: boolean; fees: Fee[] }) {
  const cart = useCart();
  const [date, setDate] = useState(minDate);
  const [time, setTime] = useState<string | null>(null);
  const [method, setMethod] = useState<"online" | "on_pickup">(payAtPickup ? "on_pickup" : "online");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { slots, loading } = usePickupSlots(date);

  if (!cart.ready) return null;
  if (!cart.lines.length) return <p className="mx-auto max-w-4xl px-4">Il carrello è vuoto. <Link href="/asporto" className="underline">Torna al menu</Link>.</p>;
  if (!payOnline && !payAtPickup) return <p className="mx-auto max-w-4xl px-4">Al momento non è possibile ordinare online.</p>;

  const feesCents = fees.reduce((a, f) => a + f.amountCents, 0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!time) return setError("Scegli l'orario di ritiro.");
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const r = await postOrder({
      lines: cart.lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity, notes: l.notes || undefined })),
      pickupDate: date, pickupTime: time, firstName: f.get("firstName"), lastName: f.get("lastName"), phone: f.get("phone"), email: f.get("email"),
      notes: f.get("notes"), promoCode: f.get("promoCode") || null, paymentMethod: method, privacyAccepted: f.get("privacy") === "on", website: f.get("website"),
    });
    if (r.ok) {
      if (method === "on_pickup") cart.clear();
      else sessionStorage.setItem("sushi-pending-order", r.orderId);
      window.location.href = r.redirectUrl;
      return;
    }
    setBusy(false);
    setError(r.error);
    setFieldErrors(r.fieldErrors ?? {});
  }

  const err = (k: string) => fieldErrors[k] && <span className="text-sm font-bold text-blood">{fieldErrors[k]}</span>;
  const input = "mt-1 block w-full border-2 border-ink bg-ice px-3 py-2";
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-[1fr_360px]" noValidate>
      <div className="space-y-8">
        <fieldset>
          <legend className="mb-3 text-2xl font-black uppercase">1. Ritiro</legend>
          <label className="block font-bold">Giorno
            <input type="date" min={minDate} max={maxDate} value={date} onChange={(e) => { setDate(e.target.value); setTime(null); }} className={input} />
          </label>
          <div className="mt-3" aria-live="polite">
            <span className="font-bold">Orario</span>
            {loading ? <p className="text-concrete">Carico gli orari…</p> : !slots.length ? <p className="text-blood">Nessun orario di ritiro disponibile in questo giorno.</p> : (
              <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label="Orario di ritiro">
                {slots.map((s) => (
                  <button type="button" key={s.time} role="radio" aria-checked={time === s.time} disabled={!s.available} onClick={() => setTime(s.time)}
                    className={`border-2 px-3 py-2 font-bold ${time === s.time ? "border-blood bg-blood text-ice" : "border-ink"} disabled:border-concrete/40 disabled:text-concrete/60 disabled:line-through`}>{s.time}</button>
                ))}
              </div>
            )}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-3 text-2xl font-black uppercase">2. I tuoi dati</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block font-bold">Nome <input name="firstName" required autoComplete="given-name" className={input} />{err("firstName")}</label>
            <label className="block font-bold">Cognome <input name="lastName" required autoComplete="family-name" className={input} />{err("lastName")}</label>
            <label className="block font-bold">Telefono <input name="phone" type="tel" required autoComplete="tel" className={input} />{err("phone")}</label>
            <label className="block font-bold">Email <input name="email" type="email" required autoComplete="email" className={input} />{err("email")}</label>
          </div>
          <label className="mt-4 block font-bold">Note sull'ordine <textarea name="notes" rows={2} maxLength={500} className={input} /></label>
          <label className="mt-4 block font-bold">Codice sconto <input name="promoCode" className={input} /></label>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        </fieldset>
        <fieldset>
          <legend className="mb-3 text-2xl font-black uppercase">3. Pagamento</legend>
          <div className="space-y-2">
            {payAtPickup && <label className="flex items-center gap-2 font-bold"><input type="radio" name="method" checked={method === "on_pickup"} onChange={() => setMethod("on_pickup")} className="accent-blood" /> Al ritiro</label>}
            {payOnline && <label className="flex items-center gap-2 font-bold"><input type="radio" name="method" checked={method === "online"} onChange={() => setMethod("online")} className="accent-blood" /> Online con carta (Stripe)</label>}
          </div>
        </fieldset>
      </div>
      <aside className="h-fit border-4 border-ink p-5 md:sticky md:top-20">
        <h2 className="mb-3 text-xl font-black uppercase">Riepilogo</h2>
        <ul className="space-y-1 text-sm">
          {cart.lines.map((l) => <li key={l.key} className="flex justify-between gap-2"><span>{l.quantity} × {l.name}</span><span>{formatEuro(l.unitCents * l.quantity)}</span></li>)}
          {fees.map((f) => <li key={f.name} className="flex justify-between"><span>{f.name}</span><span>{formatEuro(f.amountCents)}</span></li>)}
        </ul>
        <div className="mt-3 flex justify-between border-t-2 border-ink pt-3 text-xl font-black"><span>Totale</span><span>{formatEuro(cart.subtotalCents + feesCents)}</span></div>
        <p className="mt-1 text-xs text-concrete">Gli sconti vengono applicati alla conferma. Il totale definitivo è quello indicato nella conferma d'ordine.</p>
        <label className="mt-4 flex items-start gap-2 text-sm">
          <input type="checkbox" name="privacy" required className="mt-1 h-4 w-4 accent-blood" />
          <span>Ho letto l'<Link href="/privacy" className="underline" target="_blank">informativa privacy</Link>.</span>
        </label>
        {err("privacyAccepted")}
        {error && <p role="alert" className="mt-3 border-2 border-blood p-3 text-sm font-bold text-blood">{error}</p>}
        <button disabled={busy || !time} className="mt-4 w-full bg-blood px-6 py-4 text-lg font-black uppercase text-ice disabled:opacity-50">
          {busy ? "Invio…" : method === "online" ? "Paga e conferma" : "Conferma ordine"}
        </button>
      </aside>
    </form>
  );
}
