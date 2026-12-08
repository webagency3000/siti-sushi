import { userDb } from "../server/supabase";
import { euro } from "../server/format";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, cents, centsOrNull, euroInput, isoToZoned as toLocal, str, strOrNull, zonedToISO as toTs } from "./forms";
import { Badge, Button, Card, Check, Field, Flash, Input, PageTitle, Select, Table, td } from "./ui";


async function savePromo(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/promozioni", "Promozione salvata", async () => {
    const scope = str(fd, "scope") as "order" | "category" | "product";
    const kind = str(fd, "kind") as "percent" | "fixed";
    const value = kind === "percent" ? Number.parseInt(str(fd, "value"), 10) : centsOrNull(str(fd, "value"));
    if (value == null || Number.isNaN(value)) throw new Error("Valore dello sconto non valido.");
    const row = {
      name: str(fd, "name"), label: strOrNull(fd, "label"), scope, kind, value,
      target_id: scope === "order" ? null : str(fd, scope === "category" ? "category_id" : "product_id") || null,
      min_subtotal_cents: cents(fd, "min"), code: scope === "order" ? strOrNull(fd, "code")?.toUpperCase() ?? null : null,
      starts_at: toTs(str(fd, "starts_at")), ends_at: toTs(str(fd, "ends_at")), active: bool(fd, "active"),
    };
    if (!row.name) throw new Error("Il nome è obbligatorio.");
    if (scope !== "order" && !row.target_id) throw new Error("Scegli la categoria o il prodotto.");
    const db = await userDb();
    const id = str(fd, "id");
    check(id ? await db.from("promotions").update(row).eq("id", id) : await db.from("promotions").insert(row));
  });
}

async function deletePromo(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/promozioni", "Promozione eliminata", async () => {
    const db = await userDb();
    check(await db.from("promotions").delete().eq("id", str(fd, "id")));
  });
}

export default async function PromotionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const [{ data: promos }, { data: cats }, { data: prods }] = await Promise.all([
    db.from("promotions").select("*").order("created_at", { ascending: false }),
    db.from("categories").select("id, name").order("position"),
    db.from("products").select("id, name, code").order("name"),
  ]);
  const editing = promos?.find((p) => p.id === sp.modifica);
  const target = (p: { scope: string; target_id: string | null }) =>
    p.scope === "order" ? "Tutto l'ordine" : p.scope === "category" ? `Categoria: ${cats?.find((c) => c.id === p.target_id)?.name ?? "?"}` : `Prodotto: ${prods?.find((x) => x.id === p.target_id)?.name ?? "?"}`;
  return (
    <>
      <PageTitle>Promozioni</PageTitle>
      <Flash params={sp} />
      <Card title="Promozioni attive e programmate">
        <Table head={["Nome", "Si applica a", "Sconto", "Codice", "Periodo", "Stato", ""]}>
          {promos?.map((p) => (
            <tr key={p.id}>
              <td className={td}>{p.name}{p.label && <div className="text-xs text-neutral-500">Badge: {p.label}</div>}</td>
              <td className={td}>{target(p)}</td>
              <td className={td}>{p.kind === "percent" ? `${p.value}%` : euro(p.value)}{p.min_subtotal_cents > 0 && <div className="text-xs">da {euro(p.min_subtotal_cents)}</div>}</td>
              <td className={td}>{p.code ?? "automatica"}</td>
              <td className={td}>{p.starts_at ? new Date(p.starts_at).toLocaleDateString("it-IT") : "sempre"} - {p.ends_at ? new Date(p.ends_at).toLocaleDateString("it-IT") : ""}</td>
              <td className={td}><Badge tone={p.active ? "green" : "neutral"}>{p.active ? "Attiva" : "Spenta"}</Badge></td>
              <td className={td}>
                <a className="underline" href={`/admin/promozioni?modifica=${p.id}`}>Modifica</a>
                <form action={deletePromo}><input type="hidden" name="id" value={p.id} /><button className="text-xs text-red-700 underline">Elimina</button></form>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title={editing ? `Modifica: ${editing.name}` : "Nuova promozione"}>
        <form action={savePromo} className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <Field label="Nome interno"><Input name="name" required defaultValue={editing?.name} /></Field>
          <Field label="Badge sul sito (facoltativo)"><Input name="label" defaultValue={editing?.label ?? ""} placeholder="es. -10%" /></Field>
          <Field label="Si applica a">
            <Select name="scope" defaultValue={editing?.scope ?? "order"}>
              <option value="order">Tutto l'ordine</option><option value="category">Una categoria</option><option value="product">Un prodotto</option>
            </Select>
          </Field>
          <Field label="Categoria (se scelta)">
            <Select name="category_id" defaultValue={editing?.scope === "category" ? editing.target_id : ""}><option value="">-</option>{cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </Field>
          <Field label="Prodotto (se scelto)">
            <Select name="product_id" defaultValue={editing?.scope === "product" ? editing.target_id : ""}><option value="">-</option>{prods?.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}</Select>
          </Field>
          <Field label="Tipo"><Select name="kind" defaultValue={editing?.kind ?? "percent"}><option value="percent">Percentuale</option><option value="fixed">Importo fisso (€)</option></Select></Field>
          <Field label="Valore" hint="10 = 10% oppure 5,00 €"><Input name="value" required defaultValue={editing ? (editing.kind === "percent" ? editing.value : euroInput(editing.value)) : ""} /></Field>
          <Field label="Ordine minimo (€)"><Input name="min" defaultValue={euroInput(editing?.min_subtotal_cents ?? 0)} /></Field>
          <Field label="Codice sconto (solo ordine intero)" hint="Vuoto = sconto automatico"><Input name="code" defaultValue={editing?.code ?? ""} /></Field>
          <Field label="Inizio"><Input type="datetime-local" name="starts_at" defaultValue={toLocal(editing?.starts_at ?? null)} /></Field>
          <Field label="Fine"><Input type="datetime-local" name="ends_at" defaultValue={toLocal(editing?.ends_at ?? null)} /></Field>
          <div className="flex items-end gap-3"><Check name="active" label="Attiva" defaultChecked={editing?.active ?? true} /><Button>Salva</Button></div>
        </form>
      </Card>
    </>
  );
}
