import Link from "next/link";
import { getSiteData } from "@sushi/web/server/data";
import { fullAddress } from "@sushi/web/server/format";
import { Shell } from "@/components/Shell";

/** Provisional home page: the Brutalism homepage is designed in step 2. */
export default async function Home() {
  const d = await getSiteData();
  const r = d.restaurant;
  return (
    <Shell>
      <section className="bg-ink px-4 pb-20 pt-16 text-ice">
        <div className="mx-auto max-w-6xl">
          <p className="mb-4 font-bold uppercase tracking-widest text-blood">{r.cuisine} · {r.city}</p>
          <h1 className="text-6xl font-black uppercase leading-[0.85] md:text-9xl">Raw.<br />Pure.<br />Obsessed.</h1>
          <p className="mt-6 max-w-xl text-ice/70">{fullAddress(r)}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {d.settings.bookingEnabled && <Link href="/prenota" className="bg-blood px-6 py-3 font-black uppercase">Prenota un tavolo</Link>}
            {d.settings.takeawayEnabled && <Link href="/asporto" className="border-2 border-ice px-6 py-3 font-black uppercase">Ordina da asporto</Link>}
          </div>
        </div>
      </section>
    </Shell>
  );
}
