import { italianHolidays, nowIn, resolveDay } from "@sushi/core";
import { userDb } from "../server/supabase";
import { loadBase } from "../server/data";
import { longDate } from "../server/format";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, rows, str } from "./forms";
import { Badge, Button, Card, Check, Field, Flash, Input, PageTitle, Select, Table, Textarea, td } from "./ui";

async function saveFlags(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/festivita", "Regole salvate", async () => {
    const db = await userDb();
    check(await db.from("settings").update({
      weekend_is_holiday: bool(fd, "weekend"), national_holidays: bool(fd, "national"), include_san_francesco: bool(fd, "sanfrancesco"),
    }).eq("id", 1));
  });
}

async function saveException(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/festivita", "Eccezione salvata", async () => {
    const start = str(fd, "start_date");
    const end = str(fd, "end_date") || start;
    if (!start || end < start) throw new Error("Date non valide.");
    const mode = str(fd, "mode");
    const hours = mode === "hours"
      ? rows(str(fd, "hours")).map(([service, opens, closes]) => {
          const s = /cena|dinner/i.test(service ?? "") ? "dinner" : "lunch";
          if (!opens || !closes || closes <= opens) throw new Error("Orari speciali non validi.");
          return { service: s, opens, closes };
        })
      : null;
    const dayType = str(fd, "day_type");
    const db = await userDb();
    check(await db.from("calendar_exceptions").insert({
      start_date: start, end_date: end, label: str(fd, "label"),
      closed: mode === "closed", day_type: dayType === "weekday" || dayType === "holiday" ? dayType : null, hours,
    }));
  });
}

async function deleteException(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/festivita", "Eccezione eliminata", async () => {
    const db = await userDb();
    check(await db.from("calendar_exceptions").delete().eq("id", str(fd, "id")));
  });
}

export default async function HolidaysPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const { settings, calendar } = await loadBase(db);
  const { data: exceptions } = await db.from("calendar_exceptions").select("*").order("start_date");
  const today = nowIn(settings.timezone).date;
  const year = Number(today.slice(0, 4));
  const holidays = [...italianHolidays(year, { includeSanFrancesco: calendar.includeSanFrancesco }), ...italianHolidays(year + 1, { includeSanFrancesco: calendar.includeSanFrancesco })].filter((h) => h.date >= today).slice(0, 14);

  return (
    <>
      <PageTitle>Festività e chiusure</PageTitle>
      <Flash params={sp} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Regole per i prezzi festivi">
          <form action={saveFlags} className="space-y-3">
            <Check name="weekend" label="Sabato e domenica usano i prezzi festivi" defaultChecked={calendar.weekendIsHoliday} />
            <Check name="national" label="Le festività nazionali italiane usano i prezzi festivi" defaultChecked={calendar.nationalHolidays} />
            <Check name="sanfrancesco" label="Includi San Francesco (4 ottobre, festa nazionale dal 2026)" defaultChecked={calendar.includeSanFrancesco} />
            <Button>Salva regole</Button>
          </form>
        </Card>
        <Card title="Prossime festività nazionali">
          <Table head={["Data", "Festività", "Sul sito"]}>
            {holidays.map((h) => {
              const d = resolveDay(h.date, calendar);
              return (
                <tr key={h.date}>
                  <td className={`${td} capitalize`}>{longDate(h.date)}</td>
                  <td className={td}>{h.name}</td>
                  <td className={td}>{d.closed ? <Badge tone="red">Chiuso</Badge> : <Badge tone={d.dayType === "holiday" ? "amber" : "neutral"}>{d.dayType === "holiday" ? "Prezzi festivi" : "Prezzi feriali"}</Badge>}</td>
                </tr>
              );
            })}
          </Table>
          <p className="mt-2 text-xs text-neutral-500">Pasqua e Pasquetta sono calcolate automaticamente ogni anno.</p>
        </Card>
      </div>

      <Card title="Eccezioni: chiusure, periodi speciali, festività locali">
        {!exceptions?.length ? <p className="text-sm text-neutral-600">Nessuna eccezione impostata.</p> : (
          <Table head={["Periodo", "Descrizione", "Effetto", ""]}>
            {exceptions.map((e) => (
              <tr key={e.id}>
                <td className={td}>{e.start_date === e.end_date ? e.start_date : `${e.start_date} → ${e.end_date}`}</td>
                <td className={td}>{e.label}</td>
                <td className={td}>
                  {e.closed && <Badge tone="red">Chiuso</Badge>}{" "}
                  {e.day_type && <Badge tone="amber">{e.day_type === "holiday" ? "Prezzi festivi" : "Prezzi feriali"}</Badge>}{" "}
                  {e.hours && <Badge tone="blue">{(e.hours as { service: string; opens: string; closes: string }[]).map((h) => `${h.service === "lunch" ? "Pranzo" : "Cena"} ${h.opens}-${h.closes}`).join(", ") || "Nessun servizio"}</Badge>}
                </td>
                <td className={td}><form action={deleteException}><input type="hidden" name="id" value={e.id} /><button className="text-xs text-red-700 underline">Elimina</button></form></td>
              </tr>
            ))}
          </Table>
        )}
        <form action={saveException} className="mt-6 grid gap-3 border-t border-neutral-200 pt-4 md:grid-cols-3">
          <Field label="Dal"><Input type="date" name="start_date" required /></Field>
          <Field label="Al (vuoto = un solo giorno)"><Input type="date" name="end_date" /></Field>
          <Field label="Descrizione"><Input name="label" placeholder="es. Ferie estive, Santo Patrono, Vigilia" /></Field>
          <Field label="Apertura">
            <Select name="mode" defaultValue="normal">
              <option value="normal">Orari normali</option>
              <option value="closed">Chiuso</option>
              <option value="hours">Orari speciali (sotto)</option>
            </Select>
          </Field>
          <Field label="Prezzi">
            <Select name="day_type" defaultValue="">
              <option value="">Regole normali</option>
              <option value="holiday">Forza prezzi festivi</option>
              <option value="weekday">Forza prezzi feriali</option>
            </Select>
          </Field>
          <Field label="Orari speciali" hint="Una riga per servizio: Pranzo | 12:00 | 15:00">
            <Textarea name="hours" rows={2} placeholder={"Cena | 19:00 | 23:30"} />
          </Field>
          <div><Button>Aggiungi eccezione</Button></div>
        </form>
      </Card>
    </>
  );
}
