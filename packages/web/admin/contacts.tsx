import { userDb } from "../server/supabase";
import { requireStaff } from "./auth";
import { check, run } from "./actions";
import { str, strOrNull } from "./forms";
import { Button, Card, Field, Flash, Input, PageTitle, Textarea } from "./ui";

const TEXT = ["name", "tagline", "cuisine", "address_line", "postal_code", "city", "province", "country"] as const;
const OPTIONAL = ["phone", "whatsapp", "instagram", "facebook", "email", "legal_name", "vat_number"] as const;

async function saveRestaurant(fd: FormData) {
  "use server";
  await requireStaff("manager");
  await run("/admin/contatti", "Dati salvati", async () => {
    const row: Record<string, unknown> = { about: str(fd, "about") };
    for (const k of TEXT) row[k] = str(fd, k);
    for (const k of OPTIONAL) row[k] = strOrNull(fd, k);
    const lat = Number(str(fd, "latitude").replace(",", ".")), lng = Number(str(fd, "longitude").replace(",", "."));
    row.latitude = str(fd, "latitude") && Number.isFinite(lat) ? lat : null;
    row.longitude = str(fd, "longitude") && Number.isFinite(lng) ? lng : null;
    if (!row.name) throw new Error("Il nome è obbligatorio.");
    const db = await userDb();
    check(await db.from("restaurant").update(row).eq("id", 1));
  });
}

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff("manager");
  const sp = await searchParams;
  const db = await userDb();
  const { data: r } = await db.from("restaurant").select("*").eq("id", 1).single();
  const F = ({ k, label, hint }: { k: string; label: string; hint?: string }) => (
    <Field label={label} hint={hint}><Input name={k} defaultValue={r?.[k] ?? ""} /></Field>
  );
  return (
    <>
      <PageTitle>Contatti e locale</PageTitle>
      <Flash params={sp} />
      <form action={saveRestaurant}>
        <Card title="Il ristorante">
          <div className="grid gap-3 md:grid-cols-3">
            <F k="name" label="Nome" />
            <F k="tagline" label="Slogan breve" />
            <F k="cuisine" label="Tipo di cucina" />
            <div className="md:col-span-3"><Field label="Chi siamo" hint="Testo della pagina Chi siamo. Righe vuote separano i paragrafi."><Textarea name="about" rows={6} className="font-sans" defaultValue={r?.about ?? ""} /></Field></div>
          </div>
        </Card>
        <Card title="Indirizzo e mappa">
          <div className="grid gap-3 md:grid-cols-3">
            <F k="address_line" label="Via e numero" />
            <F k="postal_code" label="CAP" />
            <F k="city" label="Città" />
            <F k="province" label="Provincia (sigla)" />
            <F k="country" label="Paese" />
            <div />
            <F k="latitude" label="Latitudine" hint="Per la mappa. Es. 45.967377" />
            <F k="longitude" label="Longitudine" hint="Es. 8.855073" />
          </div>
        </Card>
        <Card title="Contatti e social">
          <div className="grid gap-3 md:grid-cols-3">
            <F k="phone" label="Telefono" hint="Con prefisso, es. +39 0332 000000" />
            <F k="whatsapp" label="WhatsApp" hint="Numero con prefisso internazionale" />
            <F k="email" label="Email pubblica" />
            <F k="instagram" label="Instagram" hint="Nome utente senza @" />
            <F k="facebook" label="Facebook (URL)" />
          </div>
        </Card>
        <Card title="Dati legali (footer e privacy)">
          <div className="grid gap-3 md:grid-cols-3">
            <F k="legal_name" label="Ragione sociale" />
            <F k="vat_number" label="Partita IVA" />
          </div>
        </Card>
        <Button>Salva tutto</Button>
      </form>
    </>
  );
}
