import { userDb } from "../server/supabase";
import { currentStaff, hasRole } from "./auth";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** GET /admin/menu/export: the menu as CSV, in the same format the import accepts. */
export async function exportMenu(): Promise<Response> {
  const me = await currentStaff();
  if (!me || !hasRole(me, "manager")) return new Response("Non autorizzato", { status: 401 });
  const db = await userDb();
  const { data } = await db.from("products").select("*, categories(name)").order("position");
  const lines = ["codice;nome;categoria;descrizione;prezzo;pezzi;ingredienti;allergeni;box;vegetariano"];
  for (const p of data ?? []) {
    lines.push([p.code, p.name, p.categories?.name, p.description, (p.price_cents / 100).toFixed(2).replace(".", ","), p.pieces, (p.ingredients ?? []).join(", "), (p.allergens ?? []).join(","), p.is_box ? "si" : "no", p.vegetarian ? "si" : "no"].map(cell).join(";"));
  }
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="menu.csv"' },
  });
}
