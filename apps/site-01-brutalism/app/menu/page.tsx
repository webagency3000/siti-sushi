import type { Metadata } from "next";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { Catalog } from "@/components/Catalog";
import { promoBadges, visibleProducts } from "@/lib";

export const metadata: Metadata = { title: "Menu", description: "Il menu completo alla carta: cucina giapponese e cinese, sushi, specialità." };

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const d = await getSiteData();
  const { c } = await searchParams;
  const products = visibleProducts(d);
  return (
    <Shell>
      <PageHead index="01 — Alla carta" title="Menu" intro="Il nostro menu alla carta. Per allergie o intolleranze chiedi al personale: adattiamo volentieri i piatti." />
      {products.length ? <Catalog products={products} categories={d.categories} orderable={false} badges={promoBadges(d)} initialSlug={c} /> : <p className="label mx-auto max-w-[1600px] px-4 py-16 text-concrete md:px-8">Il menu sarà pubblicato a breve.</p>}
    </Shell>
  );
}
