import { notFound } from "next/navigation";
import { getOrderForGuest } from "@sushi/web/server/orders";
import { euro, longDate } from "@sushi/web/server/format";
import { Shell, PageHead } from "@/components/Shell";
import { ClearCart } from "@/components/ClearCart";

export const metadata = { title: "Il tuo ordine", robots: { index: false } };

const STATUS: Record<string, string> = {
  pending_payment: "In attesa del pagamento",
  new: "Ricevuto",
  accepted: "In preparazione",
  ready: "Pronto per il ritiro",
  completed: "Ritirato",
  cancelled: "Annullato",
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; pagato?: string }> }) {
  const { id } = await params;
  const { t = "", pagato } = await searchParams;
  const o = await getOrderForGuest(id, t);
  if (!o) notFound();
  const paidJustNow = pagato && o.payment_status !== "paid" && o.status === "pending_payment";
  return (
    <Shell>
      {(o.status !== "pending_payment" || pagato) && <ClearCart />}
      <PageHead title={`Ordine n. ${o.number}`} intro={<>Stato: <strong>{STATUS[o.status]}</strong>{o.payment_method === "online" && <> · Pagamento: <strong>{o.payment_status === "paid" ? "ricevuto" : "in verifica"}</strong></>}</>} />
      <div className="mx-auto max-w-3xl px-4 py-14 md:px-8">
        {paidJustNow && <p className="mb-4 border-2 border-ink p-3">Stiamo ricevendo la conferma del pagamento da Stripe: aggiorna la pagina tra qualche secondo.</p>}
        <p className="mb-6 text-lg">Ritiro <strong className="capitalize">{longDate(o.pickup_date)}</strong> alle <strong>{String(o.pickup_time).slice(0, 5)}</strong>.</p>
        <ul className="divide-y divide-concrete/40 border-y-2 border-ink">
          {o.order_items.map((i: { name: string; quantity: number; total_cents: number }, n: number) => (
            <li key={n} className="flex justify-between py-2"><span>{i.quantity} × {i.name}</span><span>{euro(i.total_cents)}</span></li>
          ))}
          {(o.fees as { name: string; amountCents: number }[]).map((f) => <li key={f.name} className="flex justify-between py-2"><span>{f.name}</span><span>{euro(f.amountCents)}</span></li>)}
          {o.discount_cents > 0 && <li className="flex justify-between py-2"><span>Sconto</span><span>-{euro(o.discount_cents)}</span></li>}
        </ul>
        <div className="mt-3 flex justify-between text-2xl font-black"><span>Totale</span><span>{euro(o.total_cents)}</span></div>
      </div>
    </Shell>
  );
}
