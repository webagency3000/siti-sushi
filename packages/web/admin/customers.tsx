import { userDb } from "../server/supabase";
import { requireStaff, hasRole } from "./auth";
import { check, run } from "./actions";
import { str } from "./forms";
import { Button, Card, Field, Flash, Input, PageTitle, Table, td } from "./ui";

async function deleteCustomer(fd: FormData) {
  "use server";
  await requireStaff("owner");
  await run("/admin/clienti", "Dati del cliente cancellati", async () => {
    const db = await userDb();
    const id = str(fd, "id");
    const { data: c } = check(await db.from("customers").select("email").eq("id", id).single());
    // Right to erasure (GDPR art. 17): anonymise past bookings and orders, keep only what accounting needs.
    const anon = { first_name: "Cliente", last_name: "cancellato", phone: "-", email: `cancellato-${id}@invalid`, notes: "" };
    check(await db.from("bookings").update(anon).eq("customer_id", id));
    check(await db.from("orders").update({ ...anon }).eq("customer_id", id));
    check(await db.from("customers").delete().eq("id", id));
    void c;
  });
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const db = await userDb();
  const q = (sp.q ?? "").trim();
  let query = db.from("customers").select("*, bookings(count), orders(count)").order("created_at", { ascending: false }).limit(200);
  if (q) query = query.or(`first_name.ilike.%${q.replace(/[%,()]/g, "")}%,last_name.ilike.%${q.replace(/[%,()]/g, "")}%,email.ilike.%${q.replace(/[%,()]/g, "")}%,phone.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;
  return (
    <>
      <PageTitle>Clienti</PageTitle>
      <Flash params={sp} />
      <Card>
        <form className="mb-4 flex items-end gap-3">
          <Field label="Cerca"><Input name="q" defaultValue={q} placeholder="Nome, email o telefono" /></Field>
          <Button variant="secondary">Cerca</Button>
        </form>
        <Table head={["Cliente", "Contatti", "Prenotazioni", "Ordini", "Dal", ""]}>
          {data?.map((c) => (
            <tr key={c.id}>
              <td className={td}>{c.first_name} {c.last_name}</td>
              <td className={td}><a className="underline" href={`tel:${c.phone}`}>{c.phone}</a><br /><a className="text-xs underline" href={`mailto:${c.email}`}>{c.email}</a></td>
              <td className={td}>{c.bookings?.[0]?.count ?? 0}</td>
              <td className={td}>{c.orders?.[0]?.count ?? 0}</td>
              <td className={td}>{new Date(c.created_at).toLocaleDateString("it-IT")}</td>
              <td className={td}>
                {hasRole(me, "owner") && (
                  <form action={deleteCustomer}><input type="hidden" name="id" value={c.id} /><button className="text-xs text-red-700 underline">Cancella dati (GDPR)</button></form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
