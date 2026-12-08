import type { Metadata } from "next";
import { getSiteData } from "@sushi/web/server/data";
import { fullAddress } from "@sushi/web/server/format";
import { Shell, PageHead } from "@/components/Shell";
import { MapEmbed } from "@/components/MapEmbed";

export const metadata: Metadata = { title: "Contatti e orari" };

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const NAMES = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];

export default async function ContactPage() {
  const { restaurant: r, calendar } = await getSiteData();
  const address = fullAddress(r);
  const mapsQuery = encodeURIComponent(`${r.name}, ${address}`);
  return (
    <Shell>
      <PageHead title="Contatti" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-2">
        <div className="space-y-6 text-lg">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-blood">Dove siamo</h2>
            <p>{address}</p>
            <a className="underline" href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`} target="_blank" rel="noopener">Apri in Google Maps</a>
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-blood">Contatti</h2>
            {r.phone ? <p><a className="text-2xl font-black underline" href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a></p> : <p className="text-concrete">Telefono in arrivo.</p>}
            {r.whatsapp && <p><a className="underline" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`}>Scrivici su WhatsApp</a></p>}
            {r.instagram && <p><a className="underline" href={`https://instagram.com/${r.instagram.replace(/^@/, "")}`}>Instagram @{r.instagram.replace(/^@/, "")}</a></p>}
            {r.email && <p><a className="underline" href={`mailto:${r.email}`}>{r.email}</a></p>}
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-blood">Orari</h2>
            <table className="w-full"><tbody>
              {DAYS.map((d) => {
                const h = calendar.openingHours.filter((x) => x.weekday === d).sort((a, b) => a.opens.localeCompare(b.opens));
                return <tr key={d} className="border-b border-concrete/30"><th scope="row" className="py-1 text-left font-bold">{NAMES[d]}</th><td className="py-1 text-right">{h.length ? h.map((x) => `${x.opens}-${x.closes}`).join(" · ") : "Chiuso"}</td></tr>;
              })}
            </tbody></table>
          </div>
        </div>
        <MapEmbed query={mapsQuery} />
      </div>
    </Shell>
  );
}
