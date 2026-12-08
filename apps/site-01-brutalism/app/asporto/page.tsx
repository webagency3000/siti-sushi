import type { Metadata } from "next";
import Link from "next/link";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { Catalog } from "@/components/Catalog";
import { promoBadges, visibleProducts } from "@/lib";

export const metadata: Metadata = { title: "Ordina da asporto" };

export default async function TakeawayPage() {
  const d = await getSiteData();
  const products = visibleProducts(d).filter((p) => p.takeaway);
  return (
    <Shell>
      <PageHead index="Ritiro al locale" title="Asporto" intro={<>Ordina online e ritira al locale all'orario che scegli. <Link href="/carrello" className="underline">Vai al carrello</Link>.</>} />
      {!d.settings.takeawayEnabled ? <p className="mx-auto max-w-[1600px] px-4 py-14 md:px-8">Gli ordini online sono momentaneamente sospesi.</p>
        : products.length ? <Catalog products={products} categories={d.categories} orderable badges={promoBadges(d)} />
        : <p className="label mx-auto max-w-[1600px] px-4 py-16 text-concrete md:px-8">Il catalogo per l'asporto sarà disponibile a breve.</p>}
    </Shell>
  );
}
