"use client";

import { useState } from "react";
import { postCancelBooking } from "@sushi/web/client/api";

const MSG: Record<string, string> = {
  cancelled: "Prenotazione annullata. Grazie per avercelo fatto sapere.",
  too_late: "È troppo tardi per annullare online: chiamaci.",
  not_active: "Questa prenotazione non è più attiva.",
  not_found: "Prenotazione non trovata.",
};

export function CancelBooking({ token }: { token: string }) {
  const [state, setState] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (state) return <p role="status" className="text-lg font-bold">{MSG[state] ?? "Errore, riprova."}</p>;
  return (
    <button disabled={busy} onClick={async () => { setBusy(true); const r = await postCancelBooking(token); setState(r.ok ? "cancelled" : "result" in r ? String((r as { result?: string }).result) : "error"); setBusy(false); }}
      className="bg-blood px-6 py-3 font-black uppercase text-ice disabled:opacity-50">
      {busy ? "Annullo…" : "Conferma annullamento"}
    </button>
  );
}
