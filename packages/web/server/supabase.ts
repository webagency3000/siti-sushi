import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "./env";

const noSession = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

/** Service-role client: bypasses RLS. Only for server code that has already validated the request. */
export function adminDb(): SupabaseClient {
  const e = env();
  return createClient(e.supabaseUrl, e.supabaseSecretKey, noSession);
}

/** Anonymous client: sees exactly what a visitor may see (RLS). */
export function publicDb(): SupabaseClient {
  const e = env();
  return createClient(e.supabaseUrl, e.supabasePublicKey, noSession);
}

/** Client bound to the signed-in staff member's session cookie (RLS applies with their role). */
export async function userDb(): Promise<SupabaseClient> {
  const e = env();
  const store = await cookies();
  return createServerClient(e.supabaseUrl, e.supabasePublicKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: cookies are refreshed by the proxy instead.
        }
      },
    },
  });
}
