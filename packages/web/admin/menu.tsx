import { ALLERGENS } from "@sushi/core";
import { userDb } from "../server/supabase";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { slugify, str } from "./forms";
import { COLUMNS, parseMenu } from "./menu-import";
import { Button, Card, Flash, Notice, PageTitle, Textarea } from "./ui";

async function importMenu(fd: FormData) {
  "use server";
  await requireStaff("manager");
  let n = 0;
  await run("/admin/menu", "Menu importato", async () => {
    const file = fd.get("file");
    const text = file instanceof File && file.size > 0 ? await file.text() : str(fd, "text");
    const items = parseMenu(text);
    if (!items.length) throw new Error("Nessun prodotto da importare.");
    const db = await userDb();
    const { data: cats } = check(await db.from("categories").select("id, name, slug"));
    const catId = new Map(cats!.map((c) => [c.name.toLowerCase(), c.id]));
    let pos = cats!.length * 10;
    for (const name of new Set(items.map((i) => i.category))) {
      if (catId.has(name.toLowerCase())) continue;
      pos += 10;
      const { data } = check(await db.from("categories").insert({ name, slug: slugify(name), position: pos }).select("id").single());
      catId.set(name.toLowerCase(), data!.id);
    }
    const rows = items.map(({ category, ...p }, i) => ({ ...p, category_id: catId.get(category.toLowerCase())!, position: i + 1, is_demo: false }));
    check(await db.from("products").upsert(rows, { onConflict: "code" }));
    n = rows.length;
  });
  void n;
}

async function deleteDemo() {
  "use server";
  await requireStaff("manager");
  await run("/admin/menu", "Dati demo eliminati", async () => {
    const db = await userDb();
    check(await db.from("products").delete().eq("is_demo", true));
    check(await db.from("settings").update({ show_demo_data: false }).eq("id", 1));
  });
}

export default async function MenuPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const { count } = await db.from("products").select("id", { count: "exact", head: true }).eq("is_demo", true);
  return (
    <>
      <PageTitle actions={<a href="/admin/menu/export" className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm">Esporta menu (CSV)</a>}>Menu: importa ed esporta</PageTitle>
      <Flash params={sp} />
      {(count ?? 0) > 0 && (
        <Card title="Dati dimostrativi">
          <Notice tone="warn">Nel database ci sono {count} prodotti DEMO, usati solo per lo sviluppo.</Notice>
          <form action={deleteDemo}><Button variant="danger">Elimina tutti i prodotti demo e nascondili dal sito</Button></form>
        </Card>
      )}
      <Card title="Importa prodotti">
        <p className="mb-3 text-sm text-neutral-700">
          Carica un file CSV (da Excel: Salva con nome, CSV separato da punto e virgola) o incolla le righe. Colonne, in quest'ordine:
        </p>
        <code className="mb-3 block overflow-x-auto rounded bg-neutral-100 p-2 text-xs">{COLUMNS.join(";")}</code>
        <p className="mb-3 text-xs text-neutral-500">
          Esempio: <code>U01;Uramaki salmone;Uramaki;Salmone e avocado;9,50;8;riso, salmone, avocado, sesamo;4,11;no;no</code>.
          Allergeni con i numeri: {ALLERGENS.map((a) => `${a.id} ${a.key}`).join(", ")}.
          Un codice già presente aggiorna il prodotto; le categorie mancanti vengono create.
        </p>
        <form action={importMenu} className="space-y-3">
          <input type="file" name="file" accept=".csv,text/csv,text/plain" className="block text-sm" />
          <Textarea name="text" rows={8} placeholder="oppure incolla qui le righe" />
          <Button>Importa</Button>
        </form>
      </Card>
    </>
  );
}
