"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function MobileNav({ nav, phone }: { nav: [string, string][]; phone: string | null }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-expanded={open} aria-controls="menu-mobile" className="label border border-ice px-3 py-2 lg:hidden">Menu</button>
      {open && (
        <div id="menu-mobile" role="dialog" aria-modal="true" aria-label="Navigazione" className="fixed inset-0 z-50 flex flex-col bg-blood p-4 text-ice">
          <div className="flex justify-end"><button onClick={() => setOpen(false)} className="label border border-ice px-3 py-2">Chiudi</button></div>
          <nav className="mt-6 flex flex-1 flex-col justify-center gap-2">
            {nav.map(([href, label], i) => (
              <Link key={href} href={href} className="display flex items-baseline gap-4 text-[11vw] leading-none hover:text-ink">
                <span className="label text-ice/60">0{i + 1}</span>{label}
              </Link>
            ))}
          </nav>
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="label border-t border-ice/40 pt-4">Chiama {phone}</a>}
        </div>
      )}
    </>
  );
}
