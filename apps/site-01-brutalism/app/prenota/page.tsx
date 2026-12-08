import type { Metadata } from "next";
import { addDays, nowIn } from "@sushi/core";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { BookingForm } from "@/components/BookingForm";

export const metadata: Metadata = { title: "Prenota un tavolo" };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ data?: string; persone?: string }> }) {
  const d = await getSiteData();
  const sp = await searchParams;
  const today = nowIn(d.settings.timezone).date;
  return (
    <Shell>
      <PageHead index="Tavoli" title="Prenota" intro="Scegli giorno, persone e orario: vedi subito i posti disponibili." />
      {d.settings.bookingEnabled ? (
        <BookingForm initialDate={sp.data} initialParty={Number(sp.persone) || undefined} minDate={today} maxDate={addDays(today, d.settings.booking.maxAdvanceDays)} maxParty={d.settings.booking.maxPartySize} phone={d.restaurant.phone} />
      ) : (
        <p className="mx-auto max-w-[1600px] px-4 py-16 text-lg md:px-8">Le prenotazioni online sono momentaneamente sospese.{d.restaurant.phone && <> Chiamaci al <a className="underline" href={`tel:${d.restaurant.phone}`}>{d.restaurant.phone}</a>.</>}</p>
      )}
    </Shell>
  );
}
