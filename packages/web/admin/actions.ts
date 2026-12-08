import "server-only";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

/**
 * Runs an admin change, refreshes the public site, then returns to `path`
 * with a success or error message. Database permissions (RLS) still apply,
 * because changes run with the signed-in user's session.
 */
export async function run(path: string, okMessage: string, fn: () => Promise<unknown>): Promise<never> {
  let error: string | null = null;
  try {
    await fn();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  revalidatePath("/", "layout");
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${error ? `errore=${encodeURIComponent(error)}` : `ok=${encodeURIComponent(okMessage)}`}`);
}

/** Throws the Supabase error message, so `run` shows it. */
export function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(translate(res.error.message));
  return res;
}

function translate(m: string): string {
  if (m.includes("row-level security")) return "Non hai i permessi per questa modifica.";
  if (m.includes("duplicate key") && m.includes("code")) return "Esiste già un prodotto con questo codice.";
  if (m.includes("duplicate key") && m.includes("slug")) return "Esiste già una categoria con questo nome.";
  if (m.includes("violates foreign key") && m.includes("products")) return "La categoria contiene ancora dei prodotti: spostali o eliminali prima.";
  if (m.includes("duplicate key")) return "Questo elemento esiste già.";
  return m;
}
