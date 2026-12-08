import type { LegalSection } from "@sushi/web/server/legal";

export function Legal({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-14 md:px-8">
      {sections.map((s) => (
        <section key={s.title}>
          <h2 className="display-cond mb-3 text-4xl">{s.title}</h2>
          {s.paragraphs.map((p, i) => <p key={i} className="mb-2">{p}</p>)}
        </section>
      ))}
      <p className="text-sm text-concrete">Ultimo aggiornamento: dicembre 2026.</p>
    </div>
  );
}
