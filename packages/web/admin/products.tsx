import Link from "next/link";
import { ALLERGENS } from "@sushi/core";
import { userDb } from "../server/supabase";
import { euro } from "../server/format";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, centsOrNull, euroInput, int, intOrNull, list, rows, str, strOrNull, cents } from "./forms";
import { Badge, Button, Card, Check, Field, Flash, Input, Notice, PageTitle, Select, Table, Textarea, td } from "./ui";

async function saveProduct(fd: FormData) {
  "use server";
  await requireStaff("manager");
  const id = str(fd, "id");
  let savedId = id;
  await run(`/admin/prodotti`, "Prodotto salvato", async () => {
    const db = await userDb();
    const fields = {
      code: str(fd, "code"),
      category_id: str(fd, "category_id"),
      name: str(fd, "name"),
      description: strOrNull(fd, "description"),
      image_url: strOrNull(fd, "image_url"),
      ingredients: list(str(fd, "ingredients")),
      allergens: ALLERGENS.filter((a) => bool(fd, `allergen_${a.id}`)).map((a) => a.id),
      pieces: intOrNull(fd, "pieces"),
      price_cents: cents(fd, "price"),
      available: bool(fd, "available"),
      visible: bool(fd, "visible"),
      takeaway: bool(fd, "takeaway"),
      is_box: bool(fd, "is_box"),
      vegetarian: bool(fd, "vegetarian"),
      spicy: bool(fd, "spicy"),
      position: int(fd, "position"),
    };
    if (!fields.code || !fields.name || !fields.category_id) throw new Error("Codice, nome e categoria sono obbligatori.");
    // Image upload to Supabase Storage (bucket "media").
    const file = fd.get("image_file");
    if (file instanceof File && file.size > 0) {
      if (!file.type.startsWith("image/")) throw new Error("Il file deve essere un'immagine.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Immagine troppo grande (massimo 5 MB).");
      const path = `prodotti/${fields.code.replace(/[^a-zA-Z0-9_-]/g, "_")}-${Date.now()}.${file.name.split(".").pop()?.toLowerCase() ?? "jpg"}`;
      const up = await db.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw new Error(`Caricamento immagine non riuscito: ${up.error.message}`);
      fields.image_url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
    }
    if (id) {
      check(await db.from("products").update(fields).eq("id", id));
    } else {
      const res = check(await db.from("products").insert(fields).select("id").single());
      savedId = res.data!.id;
    }
    // Variants: one per line "Nome | prezzo".
    const variants = rows(str(fd, "variants")).map(([name, price], i) => ({ product_id: savedId, name: name ?? "", price_cents: centsOrNull(price ?? "") ?? 0, position: i, available: true }));
    check(await db.from("product_variants").delete().eq("product_id", savedId));
    if (variants.length) check(await db.from("product_variants").insert(variants));
  });
}

async function deleteProduct(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/prodotti", "Prodotto eliminato", async () => {
    const db = await userDb();
    check(await db.from("products").delete().eq("id", str(fd, "id")));
  });
}

async function quickToggle(fd: FormData) {
  "use server";
  await requireStaff("manager");
  const field = str(fd, "field");
  if (!["available", "visible"].includes(field)) return;
  await run(str(fd, "back") || "/admin/prodotti", "Aggiornato", async () => {
    const db = await userDb();
    check(await db.from("products").update({ [field]: str(fd, "value") === "true" }).eq("id", str(fd, "id")));
  });
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    db.from("categories").select("*").order("position"),
    db.from("products").select("*, product_variants(*)").order("position"),
  ]);
  const editing = sp.modifica ? prods?.find((p) => p.id === sp.modifica) : null;
  const showForm = !!editing || sp.nuovo !== undefined;
  const q = (sp.q ?? "").toLowerCase();
  const cat = sp.categoria ?? "";
  const filtered = (prods ?? []).filter((p) => (!cat || p.category_id === cat) && (!q || `${p.name} ${p.code}`.toLowerCase().includes(q)));
  const back = `/admin/prodotti?categoria=${cat}&q=${encodeURIComponent(q)}`;

  return (
    <>
      <PageTitle actions={<Link href="/admin/prodotti?nuovo" className="rounded-md bg-neutral-900 px-4 py-2 text-sm text-white">Nuovo prodotto</Link>}>Prodotti</PageTitle>
      <Flash params={sp} />
      {showForm && (
        <Card title={editing ? `Modifica: ${editing.name}` : "Nuovo prodotto"}>
          {editing?.is_demo && <Notice tone="warn">Questo è un prodotto DEMO: non è un piatto reale.</Notice>}
          <form action={saveProduct} className="grid gap-4 md:grid-cols-3">
            <input type="hidden" name="id" value={editing?.id ?? ""} />
            <Field label="Codice prodotto"><Input name="code" required defaultValue={editing?.code} /></Field>
            <Field label="Nome"><Input name="name" required defaultValue={editing?.name} /></Field>
            <Field label="Categoria">
              <Select name="category_id" required defaultValue={editing?.category_id}>
                {cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <div className="md:col-span-3"><Field label="Descrizione"><Textarea name="description" className="font-sans" defaultValue={editing?.description ?? ""} /></Field></div>
            <Field label="Prezzo (€)" hint="Se ci sono varianti, conta il prezzo della variante."><Input name="price" inputMode="decimal" required defaultValue={euroInput(editing?.price_cents ?? null)} /></Field>
            <Field label="Numero di pezzi"><Input type="number" name="pieces" min={1} defaultValue={editing?.pieces ?? ""} /></Field>
            <Field label="Ordine di visualizzazione"><Input type="number" name="position" defaultValue={editing?.position ?? 0} /></Field>
            <div className="md:col-span-3"><Field label="Ingredienti" hint="Separati da virgola."><Input name="ingredients" defaultValue={(editing?.ingredients ?? []).join(", ")} /></Field></div>
            <div className="md:col-span-3">
              <span className="mb-1 block text-sm font-medium text-neutral-700">Allergeni (Reg. UE 1169/2011)</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {ALLERGENS.map((a) => <Check key={a.id} name={`allergen_${a.id}`} label={a.label} defaultChecked={editing?.allergens?.includes(a.id)} />)}
              </div>
            </div>
            <div className="md:col-span-2">
              <Field label="Varianti" hint="Una per riga: Nome | prezzo. Esempio: 8 pezzi | 9,00">
                <Textarea name="variants" defaultValue={(editing?.product_variants ?? []).sort((a: { position: number }, b: { position: number }) => a.position - b.position).map((v: { name: string; price_cents: number }) => `${v.name} | ${euroInput(v.price_cents)}`).join("\n")} />
              </Field>
            </div>
            <div className="space-y-2">
              <Field label="Fotografia"><Input type="file" name="image_file" accept="image/*" /></Field>
              <Field label="oppure URL immagine"><Input name="image_url" defaultValue={editing?.image_url ?? ""} /></Field>
              {editing?.image_url && <img src={editing.image_url} alt="" className="h-20 w-20 rounded object-cover" />}
            </div>
            <div className="flex flex-wrap gap-4 md:col-span-3">
              <Check name="available" label="Disponibile" defaultChecked={editing?.available ?? true} />
              <Check name="visible" label="Visibile sul sito" defaultChecked={editing?.visible ?? true} />
              <Check name="takeaway" label="Ordinabile da asporto" defaultChecked={editing?.takeaway ?? true} />
              <Check name="is_box" label="Sushi box / specialità" defaultChecked={editing?.is_box} />
              <Check name="vegetarian" label="Vegetariano" defaultChecked={editing?.vegetarian} />
              <Check name="spicy" label="Piccante" defaultChecked={editing?.spicy} />
            </div>
            <div className="flex gap-2 md:col-span-3">
              <Button type="submit">Salva</Button>
              <Link href="/admin/prodotti" className="rounded-md border border-neutral-300 px-4 py-2 text-sm">Annulla</Link>
            </div>
          </form>
          {editing && (
            <form action={deleteProduct} className="mt-4 border-t border-neutral-200 pt-4">
              <input type="hidden" name="id" value={editing.id} />
              <Button variant="danger">Elimina prodotto</Button>
            </form>
          )}
        </Card>
      )}

      <Card>
        <form className="mb-4 flex flex-wrap items-end gap-3">
          <Field label="Cerca"><Input name="q" defaultValue={q} placeholder="Nome o codice" /></Field>
          <Field label="Categoria">
            <Select name="categoria" defaultValue={cat}>
              <option value="">Tutte</option>
              {cats?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Button variant="secondary">Filtra</Button>
        </form>
        <Table head={["Codice", "Nome", "Categoria", "Prezzo", "Stato", ""]}>
          {filtered.map((p) => (
            <tr key={p.id}>
              <td className={td}>{p.code}</td>
              <td className={td}>{p.name} {p.is_demo && <Badge tone="amber">DEMO</Badge>} {p.is_box && <Badge tone="blue">Box</Badge>}</td>
              <td className={td}>{cats?.find((c) => c.id === p.category_id)?.name}</td>
              <td className={td}>{p.product_variants?.length ? `${p.product_variants.length} varianti` : euro(p.price_cents)}</td>
              <td className={td}>
                <div className="flex flex-wrap gap-1">
                  {(["available", "visible"] as const).map((f) => (
                    <form key={f} action={quickToggle}>
                      <input type="hidden" name="id" value={p.id} /><input type="hidden" name="field" value={f} /><input type="hidden" name="value" value={String(!p[f])} /><input type="hidden" name="back" value={back} />
                      <button className="text-xs"><Badge tone={p[f] ? "green" : "red"}>{f === "available" ? (p[f] ? "Disponibile" : "Esaurito") : p[f] ? "Visibile" : "Nascosto"}</Badge></button>
                    </form>
                  ))}
                </div>
              </td>
              <td className={td}><Link className="underline" href={`/admin/prodotti?modifica=${p.id}`}>Modifica</Link></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
