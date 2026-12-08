import Link from "next/link";
import { addDays, italianHolidays, nowIn, resolveDay } from "@sushi/core";
import { userDb } from "../server/supabase";
import { loadBase } from "../server/data";
import { env } from "../server/env";
import { euro, longDate } from "../server/format";
import { requireStaff } from "./auth";
import { Card, Flash, Notice, PageTitle } from "./ui";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const db = await userDb();
  const { restaurant, settings, calendar } = await loadBase(db);
  const today = nowIn(settings.timezone).date;
  const [bookings, orders, pending, tariffs, demo, products] = await Promise.all([
    db.from("bookings").select("booking_time, party_size").eq("booking_date", today).eq("status", "confirmed"),
    db.from("orders").select("total_cents, status, payment_status").eq("pickup_date", today).neq("status", "cancelled").neq("status", "pending_payment"),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "new"),
    db.from("ayce_tariffs").select("adult_price_cents, active"),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_demo", true),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_demo", false),
  ]);
  const covers = (bookings.data ?? []).reduce((a, b) => a + b.party_size, 0);
  const revenue = (orders.data ?? []).reduce((a, o) => a + o.total_cents, 0);
  const e = env();

  const warnings: string[] = [];
  if (settings.showDemoData) warnings.push("I prodotti DEMO sono visibili sul sito. Disattivali in Impostazioni prima della pubblicazione.");
  if ((demo.count ?? 0) > 0) warnings.push(`Ci sono ${demo.count} prodotti DEMO nel database: eliminali da Menu quando carichi il menu reale.`);
  if ((products.count ?? 0) === 0) warnings.push("Il menu reale non è ancora stato caricato.");
  if (settings.ayceEnabled && (tariffs.data ?? []).some((t) => t.active && t.adult_price_cents == null)) warnings.push("Alcuni prezzi All You Can Eat sono da definire.");
  if (!restaurant.phone) warnings.push("Manca il numero di telefono del ristorante (Contatti).");
  if (!e.resendApiKey) warnings.push("Le email di conferma non sono configurate: le prenotazioni vengono registrate ma il cliente non riceve email.");
  if (!settings.notifyEmail) warnings.push("Nessuna email impostata per ricevere gli avvisi di nuovi ordini e prenotazioni (Impostazioni).");
  if (settings.payOnlineEnabled && !e.stripeSecretKey) warnings.push("Il pagamento online è attivo ma Stripe non è configurato.");

  const week = Array.from({ length: 7 }, (_, i) => resolveDay(addDays(today, i), calendar));
  const year = Number(today.slice(0, 4));
  const nextHolidays = [...italianHolidays(year), ...italianHolidays(year + 1)].filter((h) => h.date >= today).slice(0, 4);

  return (
    <>
      <PageTitle>Dashboard</PageTitle>
      <Flash params={sp} />
      {warnings.map((w) => <Notice key={w} tone="warn">{w}</Notice>)}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Prenotazioni oggi" value={String(bookings.data?.length ?? 0)} href="/admin/prenotazioni" />
        <Stat label="Coperti prenotati oggi" value={String(covers)} href="/admin/prenotazioni" />
        <Stat label="Ordini da gestire" value={String(pending.count ?? 0)} href="/admin/ordini?stato=new" />
        <Stat label="Asporto oggi" value={euro(revenue)} href="/admin/ordini" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Prossimi 7 giorni">
          <ul className="space-y-1 text-sm">
            {week.map((d) => (
              <li key={d.date} className="flex justify-between gap-2">
                <span className="capitalize">{longDate(d.date)}</span>
                <span className="text-right text-neutral-600">
                  {d.closed ? "Chiuso" : d.services.map((s) => `${s.opens}-${s.closes}`).join(" · ")}
                  {" · "}{d.dayType === "holiday" ? "festivo" : "feriale"}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Prossime festività nazionali">
          <ul className="space-y-1 text-sm">
            {nextHolidays.map((h) => (
              <li key={h.date} className="flex justify-between"><span>{h.name}</span><span className="capitalize text-neutral-600">{longDate(h.date)}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-neutral-500"><Link className="underline" href="/admin/festivita">Gestisci festività e chiusure</Link></p>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <Link href={href} className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-400">
      <div className="text-xs uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </Link>
  );
}
