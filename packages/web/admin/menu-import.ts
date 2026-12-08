import { centsOrNull } from "./forms";

/**
 * Menu import: one product per line, columns separated by ";" (as exported by Excel in Italy).
 * codice;nome;categoria;descrizione;prezzo;pezzi;ingredienti (separati da ,);allergeni (numeri 1-14 separati da ,);box (si/no);vegetariano (si/no)
 * Existing codes are updated, new codes are added, missing categories are created.
 */
export const COLUMNS = ["codice", "nome", "categoria", "descrizione", "prezzo", "pezzi", "ingredienti", "allergeni", "box", "vegetariano"];
const yes = (v: string | undefined) => /^(si|sì|s|x|1|true|yes)$/i.test((v ?? "").trim());

export function parseMenu(text: string) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines[0]?.toLowerCase().startsWith("codice")) lines.shift();
  return lines.map((l, i) => {
    const c = l.split(";").map((x) => x.trim().replace(/^"|"$/g, ""));
    const [code, name, category, description, price, pieces, ingredients, allergens, box, veg] = c;
    if (!code || !name || !category) throw new Error(`Riga ${i + 1}: codice, nome e categoria sono obbligatori.`);
    const priceCents = centsOrNull(price ?? "");
    if (priceCents === null) throw new Error(`Riga ${i + 1} (${code}): prezzo mancante.`);
    const all = (allergens ?? "").split(",").map((x) => Number(x.trim())).filter((n) => n >= 1 && n <= 14);
    return {
      code, name, category, description: description || null, price_cents: priceCents,
      pieces: pieces ? Number(pieces) || null : null,
      ingredients: (ingredients ?? "").split(",").map((x) => x.trim()).filter(Boolean),
      allergens: all, is_box: yes(box), vegetarian: yes(veg),
    };
  });
}

