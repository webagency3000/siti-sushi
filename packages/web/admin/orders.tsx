import Link from "next/link";
import { nowIn } from "@sushi/core";
import { userDb } from "../server/supabase";
import { loadBase } from "../server/data";
import { euro, longDate } from "../server/format";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { Badge, Button, Card, Field, Flash, Input, PageTitle, Select, Table, td } from "./ui";

const STATUS: Record<string, { label: string; tone: "neutral" | "green" | "amber" | "red" | "blue" }> = {
  pending_payment: { label: "Attesa pagamento", tone: "neutral" },
  new: { label: "Nuovo", tone: "amber" },
  accepted: { label: "In preparazione", tone: "blue" },
  ready: { label: "Pronto", tone: "green" },
  completed: { label: "Ritirato", tone: "neutral" },
  cancelled: { label: "Annullato", tone: "red" },
};
const NEXT: Record<string, string[]> = {
  new: ["accepted", "cancelled"],
  accepted: ["ready", "cancelled"],
  ready: ["completed"],
  pending_payment: ["cancelled"],
  completed: [],
  cancelled: [],
};

async function setStatus(fd: FormData) {
  "use server";
  await requireStaff();
  const id = String(fd.get("id"));
  const status = String(fd.get("status"));
  const back = String(fd.get("back") || "/admin/ordini");
  await run(back, "Stato aggiornato", async () => {
    const db = await userDb();
    check(await db.from("orders").update({ status }).eq("id", id));
  });
}

async function setPaid(fd: FormData) {
  "use server";
  await requireStaff();
  const id = String(fd.get("id"));
  const back = String(fd.get("back") || "/admin/ordini");
  await run(back, "Pagamento registrato", async () => {
    const db = await userDb();
    check(await db.from("orders").update({ payment_status: "paid", paid_at: new Date().toISOString() }).eq("id", id).eq("payment_method", "on_pickup"));
  });
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const db = await userDb();
  const { settings } = await loadBase(db);
  const date = sp.data ?? nowIn(settings.timezone).date;
  const stato = sp.stato ?? "";
  let q = db.from("orders").select("*, order_items(*)").order("pickup_date").order("pickup_time");
  if (stato === "new") q = q.eq("status", "new");
  else q = q.eq("pickup_date", date);
  if (stato && stato !== "new") q = q.eq("status", stato);
  const { data: orders } = await q;
  const back = `/admin/ordini?data=${date}${stato ? `&stato=${stato}` : ""}`;

  return (
    <>
      <PageTitle>Ordini da asporto</PageTitle>
      <Flash params={sp} />
      <Card>
        <form className="flex flex-wrap items-end gap-3">
          <Field label="Data di ritiro"><Input type="date" name="data" defaultValue={date} /></Field>
          <Field label="Stato">
            <Select name="stato" defaultValue={stato}>
              <option value="">Tutti</option>
              <option value="new">Nuovi (tutte le date)</option>
              {Object.entries(STATUS).filter(([k]) => k !== "new").map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
          </Field>
          <Button type="submit" variant="secondary">Filtra</Button>
        </form>
      </Card>
      {!orders?.length && <p className="text-sm text-neutral-600">Nessun ordine per questi filtri.</p>}
      <div className="space-y-4">
        {orders?.map((o) => (
          <Card key={o.id}>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span className="text-lg font-semibold">n. {o.number}</span>
              <Badge tone={STATUS[o.status]?.tone}>{STATUS[o.status]?.label}</Badge>
              <Badge tone={o.payment_status === "paid" ? "green" : "neutral"}>
                {o.payment_method === "online" ? "Online" : "Al ritiro"} · {o.payment_status === "paid" ? "pagato" : o.payment_status === "failed" ? "fallito" : "da pagare"}
              </Badge>
              <span className="ml-auto text-sm font-medium capitalize">Ritiro {longDate(o.pickup_date)} alle {String(o.pickup_time).slice(0, 5)}</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="text-sm">
                <div className="font-medium">{o.first_name} {o.last_name}</div>
                <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a> · <a className="underline" href={`mailto:${o.email}`}>{o.email}</a>
                {o.notes && <p className="mt-2 rounded bg-amber-50 p-2">Note: {o.notes}</p>}
              </div>
              <Table head={["Q.tà", "Prodotto", "Totale"]}>
                {o.order_items.map((i: { id: string; quantity: number; code: string; name: string; total_cents: number; notes: string | null }) => (
                  <tr key={i.id}>
                    <td className={td}>{i.quantity}</td>
                    <td className={td}>{i.name} <span className="text-xs text-neutral-500">({i.code})</span>{i.notes && <div className="text-xs text-amber-800">{i.notes}</div>}</td>
                    <td className={td}>{euro(i.total_cents)}</td>
                  </tr>
                ))}
                {o.discount_cents > 0 && <tr><td className={td} /><td className={td}>Sconto</td><td className={td}>-{euro(o.discount_cents)}</td></tr>}
                {o.fees_cents > 0 && <tr><td className={td} /><td className={td}>Costi aggiuntivi</td><td className={td}>{euro(o.fees_cents)}</td></tr>}
                <tr><td className={td} /><td className={`${td} font-semibold`}>Totale</td><td className={`${td} font-semibold`}>{euro(o.total_cents)}</td></tr>
              </Table>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {NEXT[o.status]?.map((s) => (
                <form key={s} action={setStatus}>
                  <input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={s} /><input type="hidden" name="back" value={back} />
                  <Button variant={s === "cancelled" ? "danger" : "primary"}>{s === "cancelled" ? "Annulla ordine" : `Segna: ${STATUS[s]?.label}`}</Button>
                </form>
              ))}
              {o.payment_method === "on_pickup" && o.payment_status !== "paid" && o.status !== "cancelled" && (
                <form action={setPaid}>
                  <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} />
                  <Button variant="secondary">Registra pagamento al ritiro</Button>
                </form>
              )}
              {o.status === "cancelled" && o.payment_status === "paid" && (
                <span className="text-sm text-red-800">Ordine pagato online e annullato: esegui il rimborso dalla dashboard Stripe.</span>
              )}
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-xs text-neutral-500"><Link className="underline" href="/admin/ordini?stato=new">Mostra tutti gli ordini nuovi</Link></p>
    </>
  );
}
