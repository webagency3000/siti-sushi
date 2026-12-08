import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DAY_TYPE_LABEL, nowIn, resolveDay } from "@sushi/core";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { TariffBoard } from "@/components/TariffBoard";

export const metadata: Metadata = { title: "Prezzi All You Can Eat" };

export default async function PricesPage() {
  const d = await getSiteData();
  if (!d.settings.ayceEnabled) notFound();
  const today = resolveDay(nowIn(d.settings.timezone).date, d.calendar);
  return (
    <Shell>
      <PageHead index="Formula" title="All you can eat" intro={<>Oltre al menu alla carta. Oggi {today.closed ? "siamo chiusi" : <>vale la tariffa <strong className="text-ice">{DAY_TYPE_LABEL[today.dayType].toLowerCase()}</strong>{today.labels.length ? ` (${today.labels.join(", ")})` : ""}</>}.</>} />
      <div className="mx-auto max-w-[1600px] px-4 py-14 md:px-8">
        <TariffBoard tariffs={d.tariffs} todayType={today.closed ? null : today.dayType} detailed />
        <p className="mt-8 max-w-2xl text-concrete">Festivo vale il sabato, la domenica e nei giorni festivi. Il prezzo bambini dipende dall'età. Preferisci la carta? <Link href="/menu" className="underline">Guarda il menu</Link>.</p>
      </div>
    </Shell>
  );
}
