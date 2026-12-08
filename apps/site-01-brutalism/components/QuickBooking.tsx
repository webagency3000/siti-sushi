"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Date and party size, then the full booking page with live availability. */
export function QuickBooking({ minDate, maxParty }: { minDate: string; maxParty: number }) {
  const router = useRouter();
  const [date, setDate] = useState(minDate);
  const [party, setParty] = useState(2);
  return (
    <form onSubmit={(e) => { e.preventDefault(); router.push(`/prenota?data=${date}&persone=${party}`); }} className="grid gap-3 bg-ink p-5 sm:grid-cols-[1fr_auto_auto] md:p-6">
      <label className="block">
        <span className="label mb-2 block text-concrete">Data</span>
        <input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} required className="field border-ice bg-ink text-ice [color-scheme:dark]" />
      </label>
      <label className="block">
        <span className="label mb-2 block text-concrete">Persone</span>
        <select value={party} onChange={(e) => setParty(Number(e.target.value))} className="field border-ice bg-ink text-ice">
          {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button className="btn btn-red self-end justify-center">Vedi orari →</button>
    </form>
  );
}
