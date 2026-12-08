"use client";

import { useState } from "react";
import Link from "next/link";
import { useAvailability, postBooking } from "@sushi/web/client/api";

const SERVICE = { lunch: "Pranzo", dinner: "Cena" } as const;

export function BookingForm({ minDate, maxDate, maxParty, phone }: { minDate: string; maxDate: string; maxParty: number; phone: string | null }) {
  const [date, setDate] = useState(minDate);
  const [party, setParty] = useState(2);
  const [time, setTime] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ emailSent: boolean } | null>(null);
  const { slots, loading } = useAvailability(date, party);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!time) return setError("Scegli un orario.");
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const r = await postBooking({
      date, time, partySize: party,
      firstName: f.get("firstName"), lastName: f.get("lastName"), phone: f.get("phone"), email: f.get("email"),
      notes: f.get("notes"), privacyAccepted: f.get("privacy") === "on", website: f.get("website"),
    });
    setBusy(false);
    if (r.ok) setDone({ emailSent: r.emailSent });
    else {
      setError(r.error);
      setFieldErrors(r.fieldErrors ?? {});
    }
  }

  if (done)
    return (
      <div role="status" className="mx-auto max-w-3xl border-4 border-ink bg-ice p-8">
        <h2 className="text-4xl font-black uppercase">Prenotazione registrata</h2>
        <p className="mt-4 text-lg">Ti aspettiamo il {date.split("-").reverse().join("/")} alle {time} per {party} {party === 1 ? "persona" : "persone"}.</p>
        <p className="mt-2 text-concrete">
          {done.emailSent ? "Ti abbiamo inviato un'email di conferma con il link per annullare." : `Non è stato possibile inviare l'email di conferma, ma la prenotazione è registrata.${phone ? ` Per modifiche chiama il ${phone}.` : ""}`}
        </p>
      </div>
    );

  const err = (k: string) => fieldErrors[k] && <span className="text-sm font-bold text-blood">{fieldErrors[k]}</span>;
  const services = (["lunch", "dinner"] as const).filter((s) => slots.some((x) => x.service === s));

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-2" noValidate>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-2xl font-black uppercase">1. Quando</legend>
        <label className="block font-bold">Data
          <input type="date" required min={minDate} max={maxDate} value={date} onChange={(e) => { setDate(e.target.value); setTime(null); }} className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2" />
        </label>
        <label className="block font-bold">Persone
          <select value={party} onChange={(e) => { setParty(Number(e.target.value)); setTime(null); }} className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2">
            {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="text-sm font-normal text-concrete">Per gruppi più numerosi {phone ? <>chiamaci al <a className="underline" href={`tel:${phone}`}>{phone}</a></> : "contattaci"}.</span>
        </label>
        <div aria-live="polite">
          <span className="font-bold">Orario</span>
          {loading ? <p className="text-concrete">Verifico la disponibilità…</p>
            : !slots.length ? <p className="text-blood">Nessun orario prenotabile in questa data (chiuso o fuori dal periodo prenotabile).</p>
            : services.map((s) => (
              <div key={s} className="mt-2">
                <div className="text-sm font-bold uppercase text-concrete">{SERVICE[s]}</div>
                <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label={SERVICE[s]}>
                  {slots.filter((x) => x.service === s).map((x) => (
                    <button type="button" key={x.time} role="radio" aria-checked={time === x.time} disabled={!x.available} onClick={() => setTime(x.time)}
                      className={`border-2 px-3 py-2 font-bold ${time === x.time ? "border-blood bg-blood text-ice" : "border-ink"} disabled:border-concrete/40 disabled:text-concrete/60 disabled:line-through`}>
                      {x.time}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-2xl font-black uppercase">2. I tuoi dati</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block font-bold">Nome <input name="firstName" required autoComplete="given-name" className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2" />{err("firstName")}</label>
          <label className="block font-bold">Cognome <input name="lastName" required autoComplete="family-name" className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2" />{err("lastName")}</label>
          <label className="block font-bold">Telefono <input name="phone" type="tel" required autoComplete="tel" className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2" />{err("phone")}</label>
          <label className="block font-bold">Email <input name="email" type="email" required autoComplete="email" className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2" />{err("email")}</label>
        </div>
        <label className="block font-bold">Note (allergie, seggiolone, occasioni…)
          <textarea name="notes" rows={3} maxLength={500} className="mt-1 block w-full border-2 border-ink bg-ice px-3 py-2" />
        </label>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="privacy" required className="mt-1 h-4 w-4 accent-blood" />
          <span>Ho letto l'<Link href="/privacy" className="underline" target="_blank">informativa privacy</Link> e acconsento al trattamento dei dati indicati, comprese eventuali informazioni su allergie, per gestire la prenotazione.</span>
        </label>
        {err("privacyAccepted")}
        {error && <p role="alert" className="border-2 border-blood p-3 font-bold text-blood">{error}</p>}
        <button disabled={busy || !time} className="w-full bg-blood px-6 py-4 text-xl font-black uppercase text-ice disabled:opacity-50">
          {busy ? "Invio…" : time ? `Prenota alle ${time}` : "Scegli un orario"}
        </button>
      </fieldset>
    </form>
  );
}
