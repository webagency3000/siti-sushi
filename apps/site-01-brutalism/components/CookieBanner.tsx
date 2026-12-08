"use client";

import Link from "next/link";
import { useState } from "react";
import { useConsent } from "@sushi/web/client/consent";

export function CookieBanner() {
  const { ready, decided, open, setOpen, save, consent } = useConsent();
  const [third, setThird] = useState(consent?.thirdParty ?? false);
  if (!ready || (decided && !open)) return null;
  return (
    <div role="dialog" aria-modal="false" aria-labelledby="cookie-title" className="fixed inset-x-0 bottom-0 z-50 border-t-4 border-blood bg-ink p-4 text-ice md:p-6">
      <div className="mx-auto max-w-5xl">
        <h2 id="cookie-title" className="mb-2 text-lg font-bold uppercase tracking-wide">Cookie</h2>
        <p className="mb-4 text-sm text-ice/80">
          Usiamo solo strumenti tecnici necessari (carrello, preferenze). Con il tuo consenso carichiamo anche la mappa di Google. <Link href="/cookie" className="underline">Cookie policy</Link>
        </p>
        {open && (
          <label className="mb-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={third} onChange={(e) => setThird(e.target.checked)} className="h-4 w-4 accent-blood" />
            Contenuti di terze parti (Google Maps)
          </label>
        )}
        <div className="flex flex-wrap gap-3">
          <button onClick={() => save({ thirdParty: false, analytics: false })} className="border-2 border-ice px-5 py-2 font-bold uppercase hover:bg-ice hover:text-ink">Rifiuta</button>
          {open ? (
            <button onClick={() => save({ thirdParty: third, analytics: false })} className="border-2 border-ice px-5 py-2 font-bold uppercase hover:bg-ice hover:text-ink">Salva scelte</button>
          ) : (
            <button onClick={() => setOpen(true)} className="border-2 border-ice px-5 py-2 font-bold uppercase hover:bg-ice hover:text-ink">Personalizza</button>
          )}
          <button onClick={() => save({ thirdParty: true, analytics: false })} className="border-2 border-blood bg-blood px-5 py-2 font-bold uppercase hover:bg-ice hover:text-ink">Accetta</button>
        </div>
      </div>
    </div>
  );
}

export function CookiePreferencesLink() {
  const { setOpen } = useConsent();
  return <button onClick={() => setOpen(true)} className="underline">Preferenze cookie</button>;
}
