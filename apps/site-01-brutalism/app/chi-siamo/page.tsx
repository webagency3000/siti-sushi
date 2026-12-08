import type { Metadata } from "next";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";

export const metadata: Metadata = { title: "Chi siamo" };

export default async function AboutPage() {
  const { restaurant: r } = await getSiteData();
  const paragraphs = r.about.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <Shell>
      <PageHead title="Chi siamo" intro={`${r.name} · ${r.cuisine} a ${r.city}`} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 text-lg">
        {paragraphs.length ? paragraphs.map((p, i) => <p key={i}>{p}</p>) : <p className="text-concrete">Il testo di presentazione sarà pubblicato a breve.</p>}
      </div>
    </Shell>
  );
}
