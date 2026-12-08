import { userDb } from "../server/supabase";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { bool, int, slugify, str, strOrNull } from "./forms";
import { Button, Card, Check, Field, Flash, Input, PageTitle, Table, td } from "./ui";

async function saveCategory(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/categorie", "Categoria salvata", async () => {
    const db = await userDb();
    const name = str(fd, "name");
    if (!name) throw new Error("Il nome è obbligatorio.");
    const row = { name, slug: slugify(str(fd, "slug") || name), description: strOrNull(fd, "description"), position: int(fd, "position"), visible: bool(fd, "visible") };
    const id = str(fd, "id");
    check(id ? await db.from("categories").update(row).eq("id", id) : await db.from("categories").insert(row));
  });
}

async function deleteCategory(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/categorie", "Categoria eliminata", async () => {
    const db = await userDb();
    check(await db.from("categories").delete().eq("id", str(fd, "id")));
  });
}

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const [{ data: cats }, { data: counts }] = await Promise.all([
    db.from("categories").select("*").order("position"),
    db.from("products").select("category_id"),
  ]);
  const n = (id: string) => counts?.filter((c) => c.category_id === id).length ?? 0;
  return (
    <>
      <PageTitle>Categorie</PageTitle>
      <Flash params={sp} />
      <Card title="Categorie del menu">
        <Table head={["Ordine", "Nome", "Descrizione", "Visibile", "Prodotti", ""]}>
          {cats?.map((c) => (
            <tr key={c.id}>
              <td className={td} colSpan={6}>
                <form action={saveCategory} className="grid items-center gap-2 md:grid-cols-[80px_1fr_2fr_100px_80px_auto]">
                  <input type="hidden" name="id" value={c.id} /><input type="hidden" name="slug" value={c.slug} />
                  <Input type="number" name="position" defaultValue={c.position} aria-label="Ordine" />
                  <Input name="name" defaultValue={c.name} aria-label="Nome" />
                  <Input name="description" defaultValue={c.description ?? ""} aria-label="Descrizione" />
                  <Check name="visible" label="Visibile" defaultChecked={c.visible} />
                  <span className="text-sm text-neutral-600">{n(c.id)}</span>
                  <Button variant="secondary" className="px-3 py-1">Salva</Button>
                </form>
                {n(c.id) === 0 && (
                  <form action={deleteCategory} className="mt-1"><input type="hidden" name="id" value={c.id} /><button className="text-xs text-red-700 underline">Elimina categoria vuota</button></form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title="Nuova categoria">
        <form action={saveCategory} className="grid gap-3 md:grid-cols-4">
          <Field label="Nome"><Input name="name" required /></Field>
          <Field label="Descrizione"><Input name="description" /></Field>
          <Field label="Ordine"><Input type="number" name="position" defaultValue={(cats?.length ?? 0) * 10 + 10} /></Field>
          <div className="flex items-end gap-3"><Check name="visible" label="Visibile" defaultChecked /><Button>Aggiungi</Button></div>
        </form>
      </Card>
    </>
  );
}
