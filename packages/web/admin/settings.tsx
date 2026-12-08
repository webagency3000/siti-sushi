import { userDb } from "../server/supabase";
import { env } from "../server/env";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, cents, euroInput, int, rows, str, strOrNull, centsOrNull } from "./forms";
import { Button, Card, Check, Field, Flash, Input, Notice, PageTitle, Textarea } from "./ui";

async function saveSettings(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/impostazioni", "Impostazioni salvate", async () => {
    const pos = (k: string, def: number, min = 0) => Math.max(min, int(fd, k, def));
    const fees = rows(str(fd, "fees")).map(([name, price]) => {
      const amountCents = centsOrNull(price ?? "");
      if (!name || amountCents === null) throw new Error(`Costo aggiuntivo non valido: ${name ?? ""}`);
      return { name, amountCents };
    });
    const db = await userDb();
    check(await db.from("settings").update({
      ayce_enabled: bool(fd, "ayce_enabled"),
      booking_enabled: bool(fd, "booking_enabled"),
      takeaway_enabled: bool(fd, "takeaway_enabled"),
      pay_online_enabled: bool(fd, "pay_online_enabled"),
      pay_at_pickup_enabled: bool(fd, "pay_at_pickup_enabled"),
      show_demo_data: bool(fd, "show_demo_data"),
      notify_email: strOrNull(fd, "notify_email"),
      booking: {
        slotIntervalMin: pos("b_slot", 15, 5), turnDurationMin: pos("b_turn", 90, 15), maxConcurrentCovers: pos("b_max", 40, 1),
        maxPartySize: pos("b_party", 10, 1), minAdvanceMin: pos("b_adv", 60), maxAdvanceDays: pos("b_days", 60, 1),
        lastSeatingBeforeCloseMin: pos("b_last", 60), cancelCutoffHours: pos("b_cancel", 2),
      },
      pickup: {
        slotIntervalMin: pos("p_slot", 15, 5), prepMinutes: pos("p_prep", 30), maxOrdersPerSlot: pos("p_max", 4, 1),
        maxAdvanceDays: pos("p_days", 2), firstPickupAfterOpenMin: pos("p_first", 15), lastPickupBeforeCloseMin: pos("p_last", 0),
      },
      ordering: { fees, minOrderCents: cents(fd, "min_order"), maxQuantityPerLine: pos("max_qty", 30, 1) },
    }).eq("id", 1));
  });
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const { data: s } = await db.from("settings").select("*").eq("id", 1).single();
  const e = env();
  const N = ({ k, v, label, hint }: { k: string; v: number; label: string; hint?: string }) => (
    <Field label={label} hint={hint}><Input type="number" name={k} defaultValue={v} min={0} /></Field>
  );
  return (
    <>
      <PageTitle>Impostazioni</PageTitle>
      <Flash params={sp} />
      <form action={saveSettings}>
        <Card title="Sezioni del sito">
          <div className="grid gap-3 md:grid-cols-2">
            <Check name="booking_enabled" label="Prenotazioni online attive" defaultChecked={s.booking_enabled} />
            <Check name="takeaway_enabled" label="Ordini da asporto attivi" defaultChecked={s.takeaway_enabled} />
            <Check name="ayce_enabled" label="Mostra la sezione All You Can Eat" defaultChecked={s.ayce_enabled} />
            <Check name="show_demo_data" label="Mostra i prodotti DEMO (solo durante lo sviluppo)" defaultChecked={s.show_demo_data} />
          </div>
        </Card>
        <Card title="Notifiche">
          <Field label="Email che riceve i nuovi ordini e prenotazioni"><Input type="email" name="notify_email" defaultValue={s.notify_email ?? ""} /></Field>
          {!e.resendApiKey && <p className="mt-2 text-xs text-amber-800">Servizio email non ancora configurato sul server.</p>}
        </Card>
        <Card title="Prenotazioni tavoli">
          <div className="grid gap-3 md:grid-cols-4">
            <N k="b_max" v={s.booking.maxConcurrentCovers} label="Coperti massimi contemporanei" />
            <N k="b_turn" v={s.booking.turnDurationMin} label="Durata del turno (min)" />
            <N k="b_slot" v={s.booking.slotIntervalMin} label="Intervallo orari (min)" />
            <N k="b_party" v={s.booking.maxPartySize} label="Persone max per prenotazione online" hint="Gruppi più grandi: invito a telefonare" />
            <N k="b_adv" v={s.booking.minAdvanceMin} label="Anticipo minimo (min)" />
            <N k="b_days" v={s.booking.maxAdvanceDays} label="Prenotabile fino a (giorni)" />
            <N k="b_last" v={s.booking.lastSeatingBeforeCloseMin} label="Ultimo ingresso prima della chiusura (min)" />
            <N k="b_cancel" v={s.booking.cancelCutoffHours} label="Annullamento online fino a (ore prima)" />
          </div>
        </Card>
        <Card title="Asporto e ritiro">
          <div className="grid gap-3 md:grid-cols-3">
            <N k="p_slot" v={s.pickup.slotIntervalMin} label="Intervallo fasce di ritiro (min)" />
            <N k="p_prep" v={s.pickup.prepMinutes} label="Tempo minimo di preparazione (min)" />
            <N k="p_max" v={s.pickup.maxOrdersPerSlot} label="Ordini massimi per fascia" />
            <N k="p_days" v={s.pickup.maxAdvanceDays} label="Ordinabile fino a (giorni avanti)" hint="0 = solo oggi" />
            <N k="p_first" v={s.pickup.firstPickupAfterOpenMin} label="Primo ritiro dopo l'apertura (min)" />
            <N k="p_last" v={s.pickup.lastPickupBeforeCloseMin} label="Ultimo ritiro prima della chiusura (min)" />
            <Field label="Ordine minimo (€)"><Input name="min_order" defaultValue={euroInput(s.ordering.minOrderCents)} /></Field>
            <N k="max_qty" v={s.ordering.maxQuantityPerLine} label="Quantità massima per prodotto" />
            <Field label="Costi aggiuntivi" hint="Uno per riga: Nome | importo. Es.: Confezione | 0,50">
              <Textarea name="fees" rows={2} defaultValue={(s.ordering.fees as { name: string; amountCents: number }[]).map((f) => `${f.name} | ${euroInput(f.amountCents)}`).join("\n")} />
            </Field>
          </div>
        </Card>
        <Card title="Pagamenti">
          <div className="space-y-2">
            <Check name="pay_at_pickup_enabled" label="Pagamento al ritiro" defaultChecked={s.pay_at_pickup_enabled} />
            <Check name="pay_online_enabled" label="Pagamento online con carta (Stripe)" defaultChecked={s.pay_online_enabled} />
            {!e.stripeSecretKey && <Notice tone="warn">Stripe non è ancora collegato: il pagamento online resta non disponibile anche se attivato.</Notice>}
          </div>
        </Card>
        <Button>Salva impostazioni</Button>
      </form>
    </>
  );
}
