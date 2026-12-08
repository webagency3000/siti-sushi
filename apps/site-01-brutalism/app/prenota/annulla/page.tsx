import { getBookingByToken } from "@sushi/web/server/bookings";
import { longDate } from "@sushi/web/server/format";
import { Shell, PageHead } from "@/components/Shell";
import { CancelBooking } from "@/components/CancelBooking";

export const metadata = { title: "Annulla prenotazione", robots: { index: false } };

export default async function CancelPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const b = await getBookingByToken(token);
  return (
    <Shell>
      <PageHead title="Annulla prenotazione" />
      <div className="mx-auto max-w-[1600px] px-4 py-14 md:px-8">
        {!b ? <p>Prenotazione non trovata. Controlla il link nell'email.</p>
          : b.status !== "confirmed" ? <p>Questa prenotazione non è più attiva.</p>
          : (
            <>
              <p className="mb-6 text-lg">{b.first_name}, prenotazione per <strong>{b.party_size} persone</strong>, <strong className="capitalize">{longDate(b.booking_date)}</strong> alle <strong>{b.booking_time.slice(0, 5)}</strong>.</p>
              <CancelBooking token={token} />
            </>
          )}
      </div>
    </Shell>
  );
}
