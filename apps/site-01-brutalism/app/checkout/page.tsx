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
      <PageHead title="Checkout" />
      {sp.annullato && <p className="mx-auto mb-6 max-w-4xl border-2 border-blood px-4 py-3 font-bold text-blood">Pagamento annullato: l'ordine non è stato confermato. Puoi riprovare.</p>}
      {d.settings.takeawayEnabled ? (
        <CheckoutForm minDate={today} maxDate={addDays(today, d.settings.pickup.maxAdvanceDays)} payOnline={online} payAtPickup={d.settings.payAtPickupEnabled} fees={d.settings.ordering.fees} />
      ) : <p className="mx-auto max-w-4xl px-4">Gli ordini online sono momentaneamente sospesi.</p>}
    </Shell>
  );
}
