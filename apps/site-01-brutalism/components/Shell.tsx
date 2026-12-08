import Link from "next/link";
import type { ReactNode } from "react";
import { getSiteData } from "@sushi/web/server/data";
import { fullAddress } from "@sushi/web/server/format";
import { CartLink } from "./CartLink";
import { CookiePreferencesLink } from "./CookieBanner";

/** Provisional layout used to test the core. The full Brutalism design replaces it in step 2. */
export async function Shell({ children }: { children: ReactNode }) {
  const { restaurant: r, settings: s } = await getSiteData();
  const nav = [
    ["/menu", "Menu"],
    ["/box", "Sushi box"],
    ...(s.ayceEnabled ? [["/prezzi", "All you can eat"]] : []),
    ...(s.bookingEnabled ? [["/prenota", "Prenota"]] : []),
    ...(s.takeawayEnabled ? [["/asporto", "Asporto"]] : []),
    ["/chi-siamo", "Chi siamo"],
    ["/contatti", "Contatti"],
  ];
  return (
    <>
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-ice focus:p-2">Vai al contenuto</a>
      <header className="sticky top-0 z-40 bg-ink text-ice">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="text-xl font-black uppercase tracking-tight">{r.name}</Link>
          <nav aria-label="Principale" className="flex flex-1 flex-wrap gap-x-4 gap-y-1 text-sm font-bold uppercase">
            {nav.map(([href, label]) => <Link key={href} href={href!} className="hover:text-blood">{label}</Link>)}
          </nav>
          {s.takeawayEnabled && <CartLink />}
        </div>
      </header>
      <main id="contenuto">{children}</main>
      <footer className="mt-24 bg-ink px-4 py-10 text-sm text-ice/80">
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          <div>
            <div className="mb-2 text-lg font-black uppercase text-ice">{r.name}</div>
            <p>{fullAddress(r)}</p>
            {r.phone && <p><a className="underline" href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a></p>}
          </div>
          <div className="space-y-1">
            {r.whatsapp && <p><a className="underline" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a></p>}
            {r.instagram && <p><a className="underline" href={`https://instagram.com/${r.instagram.replace(/^@/, "")}`}>Instagram</a></p>}
          </div>
          <div className="space-y-1">
            <p><Link className="underline" href="/privacy">Privacy policy</Link> · <Link className="underline" href="/cookie">Cookie policy</Link> · <CookiePreferencesLink /></p>
            {r.legalName && <p>{r.legalName}{r.vatNumber && ` · P.IVA ${r.vatNumber}`}</p>}
          </div>
        </div>
      </footer>
    </>
  );
}

export function PageHead({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-12">
      <h1 className="text-5xl font-black uppercase leading-none tracking-tight md:text-7xl">{title}</h1>
      {intro && <div className="mt-4 max-w-2xl text-lg text-concrete">{intro}</div>}
    </div>
  );
}
