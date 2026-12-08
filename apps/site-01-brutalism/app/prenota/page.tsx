import type { Metadata } from "next";
import { addDays, nowIn } from "@sushi/core";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { BookingForm } from "@/components/BookingForm";

export const metadata: Metadata = { title: "Prenota un tavolo" };

export default async function BookPage() {
  const d = await getSiteData();
  const today = nowIn(d.settings.timezone).date;
  return (
    <Shell>
      <PageHead title="Prenota" intro="Scegli giorno, persone e orario: vedi subito i posti disponibili." />
      {d.settings.bookingEnabled ? (
        <BookingForm minDate={today} maxDate={addDays(today, d.settings.booking.maxAdvanceDays)} maxParty={d.settings.booking.maxPartySize} phone={d.restaurant.phone} />
      ) : (
        <p className="mx-auto max-w-6xl px-4">Le prenotazioni online sono momentaneamente sospese.{d.restaurant.phone && <> Chiamaci al <a className="underline" href={`tel:${d.restaurant.phone}`}>{d.restaurant.phone}</a>.</>}</p>
      )}
    </Shell>
  );
}
