"use client";

import { useConsent } from "@sushi/web/client/consent";

/** Google Maps loads only after consent to third-party content (it sets Google cookies). */
export function MapEmbed({ query }: { query: string }) {
  const { consent, setOpen, ready } = useConsent();
  if (!ready) return <div className="aspect-square bg-ink/10" />;
  if (!consent?.thirdParty)
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-3 border-2 border-ink p-6 text-center">
        <p>La mappa è fornita da Google e usa cookie di terze parti.</p>
        <button onClick={() => setOpen(true)} className="bg-ink px-4 py-2 font-bold uppercase text-ice">Gestisci consenso</button>
      </div>
    );
  return <iframe title="Mappa" src={`https://www.google.com/maps?q=${query}&output=embed`} className="aspect-square w-full border-2 border-ink" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />;
}
