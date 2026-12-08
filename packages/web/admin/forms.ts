/** Helpers to read admin form fields. */

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const strOrNull = (f: FormData, k: string) => str(f, k) || null;
export const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
export const int = (f: FormData, k: string, def = 0) => {
  const n = Number.parseInt(str(f, k), 10);
  return Number.isFinite(n) ? n : def;
};
export const intOrNull = (f: FormData, k: string) => {
  const s = str(f, k);
  if (!s) return null;
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) ? n : null;
};

/** "12,50" or "12.50" or "12" → 1250. Empty → null. */
export function centsOrNull(v: string): number | null {
  const s = v.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new Error(`Prezzo non valido: ${v}`);
  return Math.round(n * 100);
}
export const cents = (f: FormData, k: string) => centsOrNull(str(f, k)) ?? 0;

export const euroInput = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));

export function slugify(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Lines "a | b | c" → arrays of trimmed cells, skipping empty lines. */
export function rows(v: string): string[][] {
  return v
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split("|").map((c) => c.trim()));
}

export function list(v: string): string[] {
  return v.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
}
