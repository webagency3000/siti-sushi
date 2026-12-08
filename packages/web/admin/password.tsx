"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

/**
 * Page reached from the invitation or password-reset email: the link signs the
 * person in, then they choose a password here.
 */
export default function SetPassword({ url, publicKey }: { url: string; publicKey: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const pw = String(new FormData(e.currentTarget).get("password") ?? "");
    if (pw.length < 10) return setMsg("La password deve avere almeno 10 caratteri.");
    setBusy(true);
    const sb = createBrowserClient(url, publicKey);
    const { error } = await sb.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg(`Non è stato possibile salvare la password: ${error.message}`);
    window.location.href = "/admin";
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-100 p-4 text-neutral-900">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Scegli la tua password</h1>
        {msg && <p className="rounded bg-red-50 p-2 text-sm text-red-900">{msg}</p>}
        <input type="password" name="password" minLength={10} required autoComplete="new-password" className="w-full rounded-md border border-neutral-300 px-3 py-2" aria-label="Nuova password" />
        <button disabled={busy} className="w-full rounded-md bg-neutral-900 px-4 py-2 text-white disabled:opacity-50">Salva password</button>
      </form>
    </main>
  );
}
