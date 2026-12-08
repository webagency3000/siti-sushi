import Link from "next/link";
import type { ReactNode } from "react";
import { getSiteData } from "@sushi/web/server/data";
import { fullAddress } from "@sushi/web/server/format";
import { CartLink } from "./CartLink";
import { CookiePreferencesLink } from "./CookieBanner";
import { MobileNav } from "./MobileNav";
import { RevealLines } from "./motion/Reveal";

export async function Shell({ children }: { children: ReactNode }) {
  const { restaurant: r, settings: s } = await getSiteData();
  const nav: [string, string][] = [
    ["/menu", "Menu"],
    ["/box", "Box"],
    ...(s.ayceEnabled ? ([["/prezzi", "All you can eat"]] as [string, string][]) : []),
    ...(s.takeawayEnabled ? ([["/asporto", "Asporto"]] as [string, string][]) : []),
    ["/chi-siamo", "Chi siamo"],
    ["/contatti", "Contatti"],
  ];
  const tel = r.phone?.replace(/[^\d+]/g, "");
  return (
    <>
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:bg-ice focus:p-3 focus:font-bold">Vai al contenuto</a>
      <header className="sticky top-0 z-40 border-b border-ice/10 bg-ink text-ice">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-6 px-4 md:px-8">
          <Link href="/" className="display text-xl md:text-2xl" aria-label={`${r.name}, home`}>{r.name}</Link>
          <nav aria-label="Principale" className="hidden flex-1 items-center gap-6 lg:flex">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className="label text-ice/70 transition-colors hover:text-blood">{label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {tel && <a href={`tel:${tel}`} className="label hidden px-3 py-2 hover:text-blood md:inline">{r.phone}</a>}
            {s.bookingEnabled && <Link href="/prenota" className="label hidden border border-ice px-3 py-2 transition-colors hover:bg-ice hover:text-ink sm:inline">Prenota</Link>}
            {s.takeawayEnabled && <CartLink />}
            <MobileNav nav={s.bookingEnabled ? [...nav, ["/prenota", "Prenota"]] : nav} phone={r.phone} />
          </div>
        </div>
      </header>
      <main id="contenuto" className="overflow-x-clip">{children}</main>
      <footer className="bg-ink text-ice">
        <div className="mx-auto max-w-[1600px] px-4 pb-8 pt-20 md:px-8">
          <div className="display overflow-hidden whitespace-nowrap text-[18vw] text-ice/[0.07]" aria-hidden>{r.name}</div>
          <div className="mt-8 grid gap-10 border-t border-ice/20 pt-8 md:grid-cols-4">
            <div>
              <div className="label mb-3 text-concrete">Indirizzo</div>
              <p>{fullAddress(r)}</p>
            </div>
            <div>
              <div className="label mb-3 text-concrete">Contatti</div>
              {tel && <p><a className="hover:text-blood" href={`tel:${tel}`}>{r.phone}</a></p>}
              {r.whatsapp && <p><a className="hover:text-blood" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a></p>}
              {r.instagram && <p><a className="hover:text-blood" href={`https://instagram.com/${r.instagram.replace(/^@/, "")}`}>Instagram</a></p>}
              {r.email && <p><a className="hover:text-blood" href={`mailto:${r.email}`}>{r.email}</a></p>}
            </div>
            <div>
              <div className="label mb-3 text-concrete">Sito</div>
              <ul className="space-y-1">{nav.map(([href, label]) => <li key={href}><Link className="hover:text-blood" href={href}>{label}</Link></li>)}</ul>
            </div>
            <div className="label space-y-2 text-concrete">
              <p><Link className="hover:text-ice" href="/privacy">Privacy</Link> · <Link className="hover:text-ice" href="/cookie">Cookie</Link> · <CookiePreferencesLink /></p>
              {r.legalName && <p>{r.legalName}{r.vatNumber && ` · P.IVA ${r.vatNumber}`}</p>}
              <p>© {new Date().getFullYear()} {r.name}</p>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

export function PageHead({ title, intro, index }: { title: string; intro?: ReactNode; index?: string }) {
  return (
    <div className="bg-ink text-ice">
      <div className="mx-auto max-w-[1600px] px-4 pb-14 pt-16 md:px-8 md:pb-20 md:pt-24">
        {index && <div className="label mb-6 text-blood">{index}</div>}
        <RevealLines lines={[title]} className="display break-words text-[clamp(3rem,12vw,11rem)]" />
        {intro && <div className="mt-8 max-w-2xl text-lg text-ice/70 md:text-xl">{intro}</div>}
      </div>
    </div>
  );
}
