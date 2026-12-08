import { redirect } from "next/navigation";
import { userDb } from "../server/supabase";
import { currentStaff } from "./auth";
import { Button, Field, Input, Notice } from "./ui";

export async function signIn(fd: FormData) {
  "use server";
  const db = await userDb();
  const { error } = await db.auth.signInWithPassword({ email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? "") });
  if (error) redirect("/admin/login?errore=1");
  redirect("/admin");
}

export async function signOut() {
  "use server";
  const db = await userDb();
  await db.auth.signOut();
  redirect("/admin/login");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (await currentStaff()) redirect("/admin");
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 p-4 text-neutral-900">
      <form action={signIn} className="w-full max-w-sm space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Accesso al pannello</h1>
        {sp.errore && <Notice tone="error">Email o password non corretti, oppure l'account non è abilitato.</Notice>}
        <Field label="Email"><Input type="email" name="email" required autoComplete="username" /></Field>
        <Field label="Password"><Input type="password" name="password" required autoComplete="current-password" /></Field>
        <Button type="submit" className="w-full">Entra</Button>
      </form>
    </main>
  );
}
