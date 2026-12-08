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
      <PageHead title="Sushi box" intro="Le nostre box e specialità, da gustare a casa." />
      <div className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-2 lg:grid-cols-3">
        {boxes.map((p) => <ProductCard key={p.id} p={p} orderable={d.settings.takeawayEnabled} badge={badges[p.id] ?? badges[p.categoryId]} />)}
      </div>
      {!boxes.length && <p className="mx-auto max-w-6xl px-4 text-concrete">Le box saranno pubblicate a breve.</p>}
    </Shell>
  );
}
