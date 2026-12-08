import type { LegalSection } from "@sushi/web/server/legal";

export function Legal({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4">
      {sections.map((s) => (
        <section key={s.title}>
          <h2 className="mb-2 text-2xl font-black uppercase">{s.title}</h2>
          {s.paragraphs.map((p, i) => <p key={i} className="mb-2">{p}</p>)}
        </section>
      ))}
      <p className="text-sm text-concrete">Ultimo aggiornamento: dicembre 2026.</p>
    </div>
  );
}
