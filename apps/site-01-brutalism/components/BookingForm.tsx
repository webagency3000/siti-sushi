"use client";

import { useState } from "react";
import Link from "next/link";
import { useAvailability, postBooking } from "@sushi/web/client/api";

const SERVICE = { lunch: "Pranzo", dinner: "Cena" } as const;

export function BookingForm({ minDate, maxDate, maxParty, phone, initialDate, initialParty }: { minDate: string; maxDate: string; maxParty: number; phone: string | null; initialDate?: string; initialParty?: number }) {
  const [date, setDate] = useState(initialDate && initialDate >= minDate && initialDate <= maxDate ? initialDate : minDate);
  const [party, setParty] = useState(initialParty && initialParty >= 1 && initialParty <= maxParty ? initialParty : 2);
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
      <div role="status" className="mx-auto my-16 max-w-4xl border-2 border-ink p-8 shadow-[14px_14px_0_var(--color-blood)] md:p-12">
        <div className="label mb-4 text-blood">Confermata</div>
        <h2 className="display text-[clamp(2.5rem,7vw,6rem)]">Ci vediamo.</h2>
        <p className="mt-4 text-lg">Ti aspettiamo il {date.split("-").reverse().join("/")} alle {time} per {party} {party === 1 ? "persona" : "persone"}.</p>
        <p className="mt-2 text-concrete">
          {done.emailSent ? "Ti abbiamo inviato un'email di conferma con il link per annullare." : `Non è stato possibile inviare l'email di conferma, ma la prenotazione è registrata.${phone ? ` Per modifiche chiama il ${phone}.` : ""}`}
        </p>
      </div>
    );

  const err = (k: string) => fieldErrors[k] && <span className="text-sm font-bold text-blood">{fieldErrors[k]}</span>;
  const services = (["lunch", "dinner"] as const).filter((s) => slots.some((x) => x.service === s));

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-[1600px] gap-12 px-4 py-14 md:px-8 lg:grid-cols-2 lg:gap-20" noValidate>
      <fieldset className="space-y-4">
        <legend className="display mb-4 flex items-baseline gap-3 text-4xl"><span className="label text-blood">01</span>Quando</legend>
        <label className="label block">Data
          <input type="date" required min={minDate} max={maxDate} value={date} onChange={(e) => { setDate(e.target.value); setTime(null); }} className="field mt-2" />
        </label>
        <label className="label block">Persone
          <select value={party} onChange={(e) => { setParty(Number(e.target.value)); setTime(null); }} className="field mt-2">
            {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="mt-1 block font-sans text-sm normal-case tracking-normal text-concrete">Per gruppi più numerosi {phone ? <>chiamaci al <a className="underline" href={`tel:${phone}`}>{phone}</a></> : "contattaci"}.</span>
        </label>
        <div aria-live="polite">
          <span className="label">Orario</span>
          {loading ? <p className="text-concrete">Verifico la disponibilità…</p>
            : !slots.length ? <p className="text-blood">Nessun orario prenotabile in questa data (chiuso o fuori dal periodo prenotabile).</p>
            : services.map((s) => (
              <div key={s} className="mt-2">
                <div className="display-cond mt-4 text-2xl">{SERVICE[s]}</div>
                <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label={SERVICE[s]}>
                  {slots.filter((x) => x.service === s).map((x) => (
                    <button type="button" key={x.time} role="radio" aria-checked={time === x.time} disabled={!x.available} onClick={() => setTime(x.time)}
                      className={`min-w-20 border-2 px-3 py-3 font-mono text-base transition-colors ${time === x.time ? "border-blood bg-blood text-ice" : "border-ink hover:bg-ink hover:text-ice"} disabled:cursor-not-allowed disabled:border-concrete/30 disabled:bg-transparent disabled:text-concrete/50 disabled:line-through`}>
                      {x.time}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="display mb-4 flex items-baseline gap-3 text-4xl"><span className="label text-blood">02</span>Chi</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="label block">Nome <input name="firstName" required autoComplete="given-name" className="field mt-2" />{err("firstName")}</label>
          <label className="label block">Cognome <input name="lastName" required autoComplete="family-name" className="field mt-2" />{err("lastName")}</label>
          <label className="label block">Telefono <input name="phone" type="tel" required autoComplete="tel" className="field mt-2" />{err("phone")}</label>
          <label className="label block">Email <input name="email" type="email" required autoComplete="email" className="field mt-2" />{err("email")}</label>
        </div>
        <label className="label block">Note (allergie, seggiolone, occasioni…)
          <textarea name="notes" rows={3} maxLength={500} className="field mt-2" />
        </label>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="privacy" required className="mt-1 h-4 w-4 accent-blood" />
          <span>Ho letto l'<Link href="/privacy" className="underline" target="_blank">informativa privacy</Link> e acconsento al trattamento dei dati indicati, comprese eventuali informazioni su allergie, per gestire la prenotazione.</span>
        </label>
        {err("privacyAccepted")}
        {error && <p role="alert" className="border-2 border-blood p-3 font-bold text-blood">{error}</p>}
        <button disabled={busy || !time} className="btn btn-red w-full justify-center text-xl hover:!border-ink hover:!bg-ink hover:!text-ice disabled:opacity-40">
          {busy ? "Invio…" : time ? `Prenota alle ${time}` : "Scegli un orario"}
        </button>
      </fieldset>
    </form>
  );
}
