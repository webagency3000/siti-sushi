import type { Metadata } from "next";
import { getSiteData } from "@sushi/web/server/data";
import { Shell, PageHead } from "@/components/Shell";
import { ProductCard } from "@/components/ProductCard";
import { promoBadges, visibleProducts } from "@/lib";

export const metadata: Metadata = { title: "Sushi box e specialità" };

export default async function BoxPage() {
  const d = await getSiteData();
  const boxes = visibleProducts(d).filter((p) => p.isBox);
  const badges = promoBadges(d);
  return (
    <Shell>
      <PageHead index="Box &amp; specialità" title="Box" intro="Le nostre box e specialità, da gustare a casa." />
      <div className="mx-auto grid max-w-[1600px] gap-6 px-4 py-14 sm:grid-cols-2 md:px-8 lg:grid-cols-3">
        {boxes.map((p) => <ProductCard key={p.id} p={p} orderable={d.settings.takeawayEnabled} badge={badges[p.id] ?? badges[p.categoryId]} />)}
      </div>
      {!boxes.length && <p className="label mx-auto max-w-[1600px] px-4 py-16 text-concrete md:px-8">Le box saranno pubblicate a breve.</p>}
    </Shell>
  );
}
