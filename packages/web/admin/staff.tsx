import { adminDb, userDb } from "../server/supabase";
import { env } from "../server/env";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { str } from "./forms";
import { Button, Card, Field, Flash, Input, PageTitle, Select, Table, td } from "./ui";

const ROLES = { staff: "Staff (ordini e prenotazioni)", manager: "Manager (anche menu, prezzi, impostazioni)", owner: "Titolare (anche staff e dati clienti)" };

async function invite(fd: FormData) {
  "use server";
  await requireStaff("owner");
  await run("/admin/staff", "Invito inviato", async () => {
    const email = str(fd, "email").toLowerCase();
    const role = str(fd, "role");
    if (!(role in ROLES)) throw new Error("Ruolo non valido.");
    // Creating auth users needs the service key; the owner check above guards it.
    const admin = adminDb();
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${env().siteUrl}/admin/password` });
    if (error) throw new Error(`Invito non riuscito: ${error.message}`);
    check(await admin.from("staff").upsert({ user_id: data.user.id, role, display_name: str(fd, "name") }));
  });
}

async function changeRole(fd: FormData) {
  "use server";
  const me = await requireStaff("owner");
  await run("/admin/staff", "Ruolo aggiornato", async () => {
    if (str(fd, "id") === me.userId) throw new Error("Non puoi cambiare il tuo stesso ruolo.");
    const db = await userDb();
    if (str(fd, "role") === "remove") check(await db.from("staff").delete().eq("user_id", str(fd, "id")));
    else check(await db.from("staff").update({ role: str(fd, "role") }).eq("user_id", str(fd, "id")));
  });
}

export default async function StaffPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireStaff("owner");
  const sp = await searchParams;
  const db = await userDb();
  const { data } = await db.from("staff").select("*").order("created_at");
  return (
    <>
      <PageTitle>Staff e accessi</PageTitle>
      <Flash params={sp} />
      <Card title="Chi può entrare nel pannello">
        <Table head={["Nome", "Ruolo", ""]}>
          {data?.map((s) => (
            <tr key={s.user_id}>
              <td className={td}>{s.display_name || s.user_id}{s.user_id === me.userId && " (tu)"}</td>
              <td className={td}>{ROLES[s.role as keyof typeof ROLES]}</td>
              <td className={td}>
                {s.user_id !== me.userId && (
                  <form action={changeRole} className="flex gap-2">
                    <input type="hidden" name="id" value={s.user_id} />
                    <Select name="role" defaultValue={s.role}>
                      {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      <option value="remove">Rimuovi accesso</option>
                    </Select>
                    <Button variant="secondary">Applica</Button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      <Card title="Invita una persona">
        <form action={invite} className="grid gap-3 md:grid-cols-4">
          <Field label="Nome"><Input name="name" required /></Field>
          <Field label="Email"><Input type="email" name="email" required /></Field>
          <Field label="Ruolo"><Select name="role" defaultValue="staff">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
          <div className="flex items-end"><Button>Invia invito</Button></div>
        </form>
        <p className="mt-2 text-xs text-neutral-500">La persona riceve un'email per scegliere la password.</p>
      </Card>
    </>
  );
}
