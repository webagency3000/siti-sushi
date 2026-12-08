import type { Metadata } from "next";
import { Shell, PageHead } from "@/components/Shell";
import { CartView } from "@/components/CartView";

export const metadata: Metadata = { title: "Carrello", robots: { index: false } };

export default function CartPage() {
  return (
    <Shell>
      <PageHead title="Carrello" />
      <CartView />
    </Shell>
  );
}
