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

function tzOffsetMs(ts: number, tz: string): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ts));
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - ts;
}

/** "2026-12-24T19:00" in the restaurant's zone → ISO timestamp. */
export function zonedToISO(local: string, tz = "Europe/Rome"): string | null {
  if (!local) return null;
  const guess = Date.parse(`${local}:00Z`);
  if (Number.isNaN(guess)) return null;
  return new Date(guess - tzOffsetMs(guess - tzOffsetMs(guess, tz), tz)).toISOString();
}

/** ISO timestamp → "YYYY-MM-DDTHH:MM" in the restaurant's zone, for datetime-local inputs. */
export function isoToZoned(iso: string | null, tz = "Europe/Rome"): string {
  if (!iso) return "";
  const ts = Date.parse(iso);
  return new Date(ts + tzOffsetMs(ts, tz)).toISOString().slice(0, 16);
}
