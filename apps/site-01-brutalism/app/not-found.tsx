import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ink p-6 text-ice">
      <h1 className="text-8xl font-black">404</h1>
      <p>Pagina non trovata.</p>
      <Link href="/" className="bg-blood px-6 py-3 font-black uppercase">Torna alla home</Link>
    </main>
  );
}
