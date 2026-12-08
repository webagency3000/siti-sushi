import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DAY_TYPE_HINT, DAY_TYPE_LABEL, SERVICE_LABEL, formatEuro, nowIn, resolveDay, tariffGrid } from "@sushi/core";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";

export const metadata: Metadata = { title: "Prezzi All You Can Eat" };

export default async function PricesPage() {
  const d = await getSiteData();
  if (!d.settings.ayceEnabled) notFound();
  const grid = tariffGrid(d.tariffs);
  const today = resolveDay(nowIn(d.settings.timezone).date, d.calendar);
  return (
    <Shell>
      <PageHead title="All you can eat" intro={<>Oltre al menu alla carta, è disponibile la formula All You Can Eat. Oggi vale la tariffa <strong>{DAY_TYPE_LABEL[today.dayType].toLowerCase()}</strong>{today.closed ? " (oggi siamo chiusi)" : ""}.</>} />
      <div className="mx-auto grid max-w-6xl gap-0 border-2 border-ink px-0 sm:grid-cols-2">
        {grid.map(({ service, dayType, tariff }) => (
          <div key={`${service}-${dayType}`} className={`border-2 border-ink p-6 ${dayType === "holiday" ? "bg-ink text-ice" : ""}`}>
            <div className="text-sm font-bold uppercase tracking-widest text-blood">{DAY_TYPE_LABEL[dayType]} · {DAY_TYPE_HINT[dayType]}</div>
            <div className="text-4xl font-black uppercase">{SERVICE_LABEL[service]}</div>
            <div className="my-4 text-6xl font-black">{tariff?.adultPriceCents != null ? formatEuro(tariff.adultPriceCents) : "Da definire"}</div>
            {tariff && (
              <ul className="space-y-1 text-sm">
                {tariff.childBands.map((b) => <li key={b.label}>{b.label}: {b.priceCents === 0 ? "gratis" : formatEuro(b.priceCents)}</li>)}
                {tariff.coverChargeCents > 0 && <li>Coperto: {formatEuro(tariff.coverChargeCents)} a persona</li>}
                {tariff.supplements.map((s) => <li key={s.name}>{s.name}: {formatEuro(s.priceCents)} {s.perPerson ? "a persona" : "a tavolo"}{s.optional ? " (facoltativo)" : ""}</li>)}
                <li>Bevande {tariff.drinksIncluded ? "incluse" : "escluse"} · Dessert {tariff.dessertIncluded ? "incluso" : "escluso"}</li>
                {tariff.conditions && <li className="pt-2 opacity-80">{tariff.conditions}</li>}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Shell>
  );
}
