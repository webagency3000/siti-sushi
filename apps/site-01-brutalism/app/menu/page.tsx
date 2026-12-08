import type { Metadata } from "next";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { Catalog } from "@/components/Catalog";
import { promoBadges, visibleProducts } from "@/lib";

export const metadata: Metadata = { title: "Menu", description: "Il menu completo alla carta: cucina giapponese e cinese, sushi, specialità." };

export default async function MenuPage() {
  const d = await getSiteData();
  const products = visibleProducts(d);
  return (
    <Shell>
      <PageHead title="Menu" intro="Il nostro menu alla carta. Per allergie o intolleranze chiedi al personale: adattiamo volentieri i piatti." />
      {products.length ? <Catalog products={products} categories={d.categories} orderable={false} badges={promoBadges(d)} /> : <p className="mx-auto max-w-6xl px-4 text-concrete">Il menu sarà pubblicato a breve.</p>}
    </Shell>
  );
}
