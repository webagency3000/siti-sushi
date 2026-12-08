import { candidateTimes, nowIn, peakCovers, resolveDay, type ExistingBooking } from "@sushi/core";
import { adminDb, userDb } from "../server/supabase";
import { loadBase } from "../server/data";
import { longDate } from "../server/format";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { str, int, bool } from "./forms";
import { Badge, Button, Card, Check, Field, Flash, Input, Notice, PageTitle, Select, Table, Textarea, td } from "./ui";

const STATUS: Record<string, { label: string; tone: "neutral" | "green" | "amber" | "red" | "blue" }> = {
  confirmed: { label: "Confermata", tone: "green" },
  completed: { label: "Arrivati", tone: "blue" },
  no_show: { label: "Non presentati", tone: "amber" },
  cancelled: { label: "Annullata", tone: "red" },
};

async function setStatus(fd: FormData) {
  "use server";
  await requireStaff();
  const status = str(fd, "status");
  await run(str(fd, "back"), "Prenotazione aggiornata", async () => {
    const db = await userDb();
    check(await db.from("bookings").update({ status, ...(status === "cancelled" ? { cancelled_at: new Date().toISOString() } : {}) }).eq("id", str(fd, "id")));
  });
}

async function saveStaffNotes(fd: FormData) {
  "use server";
  await requireStaff();
  await run(str(fd, "back"), "Nota salvata", async () => {
    const db = await userDb();
    check(await db.from("bookings").update({ staff_notes: str(fd, "staff_notes") }).eq("id", str(fd, "id")));
  });
}

/** Booking taken by phone or at the door. Staff may override capacity on purpose. */
async function addBooking(fd: FormData) {
  "use server";
  await requireStaff();
  const date = str(fd, "date");
  await run(`/admin/prenotazioni?data=${date}`, "Prenotazione inserita", async () => {
    const { error } = await adminDb().rpc("create_booking", {
      p_date: date, p_time: str(fd, "time"), p_party: int(fd, "party", 2),
      p_first: str(fd, "first_name"), p_last: str(fd, "last_name") || "-",
      p_email: str(fd, "email") || `telefono-${Date.now()}@senza-email.invalid`, p_phone: str(fd, "phone"),
      p_notes: str(fd, "notes"), p_source: "phone", p_ignore_capacity: bool(fd, "force"),
    });
    if (error?.message === "full") throw new Error("Capienza superata per quell'orario. Spunta \"Ignora capienza\" per inserirla comunque.");
    if (error?.message === "duplicate") throw new Error("Esiste già una prenotazione di questo cliente in quella fascia.");
    if (error) throw new Error(error.message);
  });
}

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff();
  const sp = await searchParams;
  const db = await userDb();
  const { settings, calendar } = await loadBase(db);
  const date = sp.data ?? nowIn(settings.timezone).date;
  const day = resolveDay(date, calendar);
  const { data: list } = await db.from("bookings").select("*").eq("booking_date", date).order("booking_time");
  const existing: ExistingBooking[] = (list ?? []).map((b) => ({ date: b.booking_date, time: b.booking_time.slice(0, 5), partySize: b.party_size, status: b.status, durationMin: b.duration_min }));
  const times = candidateTimes(date, calendar, settings.booking);
  const back = `/admin/prenotazioni?data=${date}`;
  const active = (list ?? []).filter((b) => b.status === "confirmed" || b.status === "completed");

  return (
    <>
      <PageTitle>Prenotazioni</PageTitle>
      <Flash params={sp} />
      <Card>
        <form className="flex flex-wrap items-end gap-3">
          <Field label="Data"><Input type="date" name="data" defaultValue={date} /></Field>
          <Button type="submit" variant="secondary">Mostra</Button>
          <span className="text-sm capitalize text-neutral-600">
            {longDate(date)} · {day.closed ? "chiuso" : day.services.map((s) => `${s.opens}-${s.closes}`).join(", ")} · {active.length} prenotazioni, {active.reduce((a, b) => a + b.party_size, 0)} coperti
          </span>
        </form>
      </Card>
      {day.closed && <Notice tone="warn">Il ristorante risulta chiuso in questa data ({day.labels.join(", ")}).</Notice>}

      <Card title="Elenco">
        {!list?.length ? <p className="text-sm text-neutral-600">Nessuna prenotazione.</p> : (
          <Table head={["Ora", "Pers.", "Cliente", "Note", "Stato", ""]}>
            {list.map((b) => (
              <tr key={b.id}>
                <td className={`${td} font-semibold`}>{b.booking_time.slice(0, 5)}</td>
                <td className={td}>{b.party_size}</td>
                <td className={td}>
                  {b.first_name} {b.last_name}<br />
                  <a className="text-xs underline" href={`tel:${b.phone}`}>{b.phone}</a>
                  {!b.email.endsWith(".invalid") && <> · <a className="text-xs underline" href={`mailto:${b.email}`}>{b.email}</a></>}
                  <div className="text-xs text-neutral-500">{b.source === "web" ? "Online" : "Telefono/sala"}</div>
                </td>
                <td className={`${td} max-w-xs`}>
                  {b.notes && <p className="mb-1 text-xs">{b.notes}</p>}
                  <form action={saveStaffNotes} className="flex gap-1">
                    <input type="hidden" name="id" value={b.id} /><input type="hidden" name="back" value={back} />
                    <Input name="staff_notes" defaultValue={b.staff_notes} placeholder="Nota interna (tavolo...)" className="text-xs" />
                    <Button variant="secondary" className="px-2 text-xs">OK</Button>
                  </form>
                </td>
                <td className={td}><Badge tone={STATUS[b.status]?.tone}>{STATUS[b.status]?.label}</Badge></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {(["completed", "no_show", "cancelled", "confirmed"] as const).filter((s) => s !== b.status).map((s) => (
                      <form key={s} action={setStatus}>
                        <input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={s} /><input type="hidden" name="back" value={back} />
                        <Button variant={s === "cancelled" ? "danger" : "secondary"} className="px-2 py-1 text-xs">{STATUS[s]?.label}</Button>
                      </form>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {times.length > 0 && (
        <Card title="Occupazione per orario">
          <div className="grid grid-cols-3 gap-2 text-sm sm:grid-cols-6">
            {times.map((t) => {
              const used = peakCovers(existing, date, t.time, settings.booking.turnDurationMin);
              const pct = Math.min(100, Math.round((used / Math.max(1, settings.booking.maxConcurrentCovers)) * 100));
              return (
                <div key={t.time} className="rounded border border-neutral-200 p-2">
                  <div className="font-medium">{t.time}</div>
                  <div className="text-xs text-neutral-600">{used}/{settings.booking.maxConcurrentCovers}</div>
                  <div className="mt-1 h-1.5 rounded bg-neutral-100"><div className={`h-1.5 rounded ${pct >= 100 ? "bg-red-600" : pct > 75 ? "bg-amber-500" : "bg-green-600"}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card title="Aggiungi prenotazione (telefono o sala)">
        <form action={addBooking} className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="date" value={date} />
          <Field label="Orario">
            <Select name="time" required>
              {times.map((t) => <option key={t.time} value={t.time}>{t.time}</option>)}
            </Select>
          </Field>
          <Field label="Persone"><Input type="number" name="party" min={1} max={200} defaultValue={2} required /></Field>
          <Field label="Telefono"><Input name="phone" required /></Field>
          <Field label="Nome"><Input name="first_name" required /></Field>
          <Field label="Cognome"><Input name="last_name" /></Field>
          <Field label="Email (facoltativa)"><Input type="email" name="email" /></Field>
          <div className="md:col-span-2"><Field label="Note"><Textarea name="notes" rows={2} className="font-sans" /></Field></div>
          <div className="flex flex-col justify-end gap-3">
            <Check name="force" label="Ignora capienza" />
            <Button type="submit" disabled={!times.length}>Inserisci</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
