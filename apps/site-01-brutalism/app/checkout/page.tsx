import type { Metadata } from "next";
import { addDays, nowIn } from "@sushi/core";
import { getSiteData } from "@sushi/web/server/data";
import { stripe } from "@sushi/web/server/stripe";
import { Shell, PageHead } from "@/components/Shell";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ annullato?: string }> }) {
  const d = await getSiteData();
  const sp = await searchParams;
  const today = nowIn(d.settings.timezone).date;
  const online = d.settings.payOnlineEnabled && !!stripe();
  return (
    <Shell>
      <PageHead index="Asporto" title="Ordine" />
      {sp.annullato && <p className="mx-4 mt-8 max-w-[1600px] border-2 border-blood px-4 py-3 font-bold text-blood md:mx-8">Pagamento annullato: l'ordine non è stato confermato. Puoi riprovare.</p>}
      {d.settings.takeawayEnabled ? (
        <CheckoutForm minDate={today} maxDate={addDays(today, d.settings.pickup.maxAdvanceDays)} payOnline={online} payAtPickup={d.settings.payAtPickupEnabled} fees={d.settings.ordering.fees} />
      ) : <p className="mx-auto max-w-[1600px] px-4 py-14 md:px-8">Gli ordini online sono momentaneamente sospesi.</p>}
    </Shell>
  );
}
