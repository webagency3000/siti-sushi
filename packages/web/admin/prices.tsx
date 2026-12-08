import { DAY_TYPE_HINT, DAY_TYPE_LABEL, SERVICE_LABEL } from "@sushi/core";
import { userDb } from "../server/supabase";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, cents, centsOrNull, euroInput, rows, str } from "./forms";
import { Button, Card, Check, Field, Flash, Input, Notice, PageTitle, Textarea } from "./ui";

async function saveTariff(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/prezzi", "Tariffa salvata", async () => {
    const childBands = rows(str(fd, "child_bands")).map(([label, min, max, price]) => {
      const minAge = Number(min), maxAge = Number(max), priceCents = centsOrNull(price ?? "");
      if (!label || !Number.isInteger(minAge) || !Number.isInteger(maxAge) || minAge > maxAge || priceCents === null)
        throw new Error(`Fascia bambini non valida: "${[label, min, max, price].join(" | ")}"`);
      return { label, minAge, maxAge, priceCents };
    });
    const supplements = rows(str(fd, "supplements")).map(([name, price, per, opt]) => {
      const priceCents = centsOrNull(price ?? "");
      if (!name || priceCents === null) throw new Error(`Supplemento non valido: "${name ?? ""}"`);
      return { name, priceCents, perPerson: !/tavolo/i.test(per ?? ""), optional: /facolt|opzion|si|sì/i.test(opt ?? "") };
    });
    const db = await userDb();
    check(await db.from("ayce_tariffs").update({
      adult_price_cents: centsOrNull(str(fd, "adult")),
      child_bands: childBands,
      supplements,
      cover_charge_cents: cents(fd, "cover"),
      drinks_included: bool(fd, "drinks"),
      dessert_included: bool(fd, "dessert"),
      conditions: str(fd, "conditions"),
      active: bool(fd, "active"),
    }).eq("id", str(fd, "id")));
  });
}

async function copyToAll(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/prezzi", "Fasce bambini, supplementi, coperto e condizioni copiati su tutte le tariffe", async () => {
    const db = await userDb();
    const { data: src } = check(await db.from("ayce_tariffs").select("*").eq("id", str(fd, "id")).single());
    check(await db.from("ayce_tariffs").update({
      child_bands: src!.child_bands, supplements: src!.supplements, cover_charge_cents: src!.cover_charge_cents,
      drinks_included: src!.drinks_included, dessert_included: src!.dessert_included, conditions: src!.conditions,
    }).neq("id", src!.id));
  });
}

export default async function PricesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const [{ data: tariffs }, { data: st }] = await Promise.all([db.from("ayce_tariffs").select("*"), db.from("settings").select("ayce_enabled").single()]);
  const order = ["weekday:lunch", "weekday:dinner", "holiday:lunch", "holiday:dinner"];
  const sorted = (tariffs ?? []).sort((a, b) => order.indexOf(`${a.day_type}:${a.service}`) - order.indexOf(`${b.day_type}:${b.service}`));
  return (
    <>
      <PageTitle>Prezzi All You Can Eat</PageTitle>
      <Flash params={sp} />
      {!st?.ayce_enabled && <Notice tone="info">La sezione All You Can Eat è nascosta dal sito (si attiva in Impostazioni).</Notice>}
      <p className="mb-4 text-sm text-neutral-600">
        Feriale = lunedì-venerdì. Festivo = sabato, domenica e festività (calendario in <a className="underline" href="/admin/festivita">Festività e chiusure</a>).
        Un prezzo vuoto compare sul sito come "da definire".
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        {sorted.map((t) => (
          <Card key={t.id} title={`${SERVICE_LABEL[t.service as "lunch"]} ${DAY_TYPE_LABEL[t.day_type as "weekday"].toLowerCase()} · ${DAY_TYPE_HINT[t.day_type as "weekday"]}`}>
            <form action={saveTariff} className="space-y-3">
              <input type="hidden" name="id" value={t.id} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Prezzo adulto (€)"><Input name="adult" inputMode="decimal" defaultValue={euroInput(t.adult_price_cents)} /></Field>
                <Field label="Coperto a persona (€)"><Input name="cover" inputMode="decimal" defaultValue={euroInput(t.cover_charge_cents)} /></Field>
              </div>
              <Field label="Fasce bambini" hint="Una per riga: Etichetta | età min | età max | prezzo. Es.: Bambini 4-10 anni | 4 | 10 | 12,90. Oltre l'ultima fascia si paga il prezzo adulto.">
                <Textarea name="child_bands" defaultValue={(t.child_bands as { label: string; minAge: number; maxAge: number; priceCents: number }[]).map((b) => `${b.label} | ${b.minAge} | ${b.maxAge} | ${euroInput(b.priceCents)}`).join("\n")} />
              </Field>
              <Field label="Supplementi" hint="Una per riga: Nome | prezzo | persona o tavolo | obbligatorio o facoltativo.">
                <Textarea name="supplements" defaultValue={(t.supplements as { name: string; priceCents: number; perPerson: boolean; optional: boolean }[]).map((s) => `${s.name} | ${euroInput(s.priceCents)} | ${s.perPerson ? "persona" : "tavolo"} | ${s.optional ? "facoltativo" : "obbligatorio"}`).join("\n")} />
              </Field>
              <div className="flex flex-wrap gap-4">
                <Check name="drinks" label="Bevande incluse" defaultChecked={t.drinks_included} />
                <Check name="dessert" label="Dessert incluso" defaultChecked={t.dessert_included} />
                <Check name="active" label="Tariffa attiva" defaultChecked={t.active} />
              </div>
              <Field label="Condizioni particolari"><Textarea name="conditions" className="font-sans" defaultValue={t.conditions} /></Field>
              <Button>Salva</Button>
            </form>
            <form action={copyToAll} className="mt-2"><input type="hidden" name="id" value={t.id} /><button className="text-xs underline">Copia fasce, supplementi, coperto e condizioni sulle altre tariffe</button></form>
          </Card>
        ))}
      </div>
    </>
  );
}
