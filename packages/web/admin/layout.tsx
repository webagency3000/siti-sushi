import type { ReactNode } from "react";
import Link from "next/link";
import { requireStaff, hasRole } from "./auth";
import { signOut } from "./login";

const NAV: { href: string; label: string; min: "staff" | "manager" | "owner" }[] = [
  { href: "/admin", label: "Dashboard", min: "staff" },
  { href: "/admin/ordini", label: "Ordini", min: "staff" },
  { href: "/admin/prenotazioni", label: "Prenotazioni", min: "staff" },
  { href: "/admin/clienti", label: "Clienti", min: "staff" },
  { href: "/admin/prodotti", label: "Prodotti", min: "manager" },
  { href: "/admin/categorie", label: "Categorie", min: "manager" },
  { href: "/admin/menu", label: "Menu (import/export)", min: "manager" },
  { href: "/admin/prezzi", label: "Prezzi All You Can Eat", min: "manager" },
  { href: "/admin/promozioni", label: "Promozioni", min: "manager" },
  { href: "/admin/orari", label: "Orari", min: "manager" },
  { href: "/admin/festivita", label: "Festività e chiusure", min: "manager" },
  { href: "/admin/contatti", label: "Contatti e locale", min: "manager" },
  { href: "/admin/impostazioni", label: "Impostazioni", min: "manager" },
  { href: "/admin/staff", label: "Staff e accessi", min: "owner" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireStaff();
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 md:flex">
      <aside className="border-b border-neutral-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/admin" className="font-semibold">Pannello</Link>
          <Link href="/" className="text-xs text-neutral-500 underline">Vai al sito</Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
          {NAV.filter((n) => hasRole(me, n.min)).map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded px-3 py-2 text-sm hover:bg-neutral-100">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-neutral-200 px-5 py-4 text-xs text-neutral-500 md:block">
          <div className="truncate">{me.name}</div>
          <div className="mb-2">Ruolo: {me.role}</div>
          <form action={signOut}><button className="underline">Esci</button></form>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-4 md:p-8">{children}</main>
    </div>
  );
}
