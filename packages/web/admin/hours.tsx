import { userDb } from "../server/supabase";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, str } from "./forms";
import { Button, Card, Check, Flash, Input, PageTitle } from "./ui";

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const NAMES = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
const SERVICES = [["lunch", "Pranzo"], ["dinner", "Cena"]] as const;

async function saveHours(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/orari", "Orari salvati", async () => {
    const rows = [];
    for (const d of DAYS)
      for (const [s, label] of SERVICES) {
        if (!bool(fd, `${d}_${s}_open`)) continue;
        const opens = str(fd, `${d}_${s}_from`), closes = str(fd, `${d}_${s}_to`);
        if (!opens || !closes || closes <= opens) throw new Error(`${NAMES[d]} ${label.toLowerCase()}: orario non valido.`);
        rows.push({ weekday: d, service: s, opens, closes });
      }
    const db = await userDb();
    check(await db.from("opening_hours").delete().gte("weekday", 0));
    if (rows.length) check(await db.from("opening_hours").insert(rows));
  });
}

export default async function HoursPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const { data } = await db.from("opening_hours").select("*");
  const get = (d: number, s: string) => data?.find((h) => h.weekday === d && h.service === s);
  return (
    <>
      <PageTitle>Orari di apertura</PageTitle>
      <Flash params={sp} />
      <Card>
        <p className="mb-4 text-sm text-neutral-600">Questi orari valgono per prenotazioni e ritiro da asporto. Chiusure straordinarie e orari speciali si impostano in Festività e chiusure.</p>
        <form action={saveHours} className="space-y-3">
          {DAYS.map((d) => (
            <div key={d} className="grid items-center gap-2 border-b border-neutral-100 pb-3 md:grid-cols-[120px_1fr_1fr]">
              <div className="font-medium">{NAMES[d]}</div>
              {SERVICES.map(([s, label]) => {
                const h = get(d, s);
                return (
                  <div key={s} className="flex flex-wrap items-center gap-2">
                    <Check name={`${d}_${s}_open`} label={label} defaultChecked={!!h} />
                    <Input type="time" name={`${d}_${s}_from`} defaultValue={h?.opens.slice(0, 5) ?? (s === "lunch" ? "12:00" : "19:00")} className="w-28" aria-label={`${NAMES[d]} ${label} dalle`} />
                    <span>-</span>
                    <Input type="time" name={`${d}_${s}_to`} defaultValue={h?.closes.slice(0, 5) ?? (s === "lunch" ? "14:30" : "22:30")} className="w-28" aria-label={`${NAMES[d]} ${label} alle`} />
                  </div>
                );
              })}
            </div>
          ))}
          <Button>Salva orari</Button>
        </form>
      </Card>
    </>
  );
}
