"use client";

import Link from "next/link";
import { useCart } from "@sushi/web/client/cart";

export function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/carrello" className="label flex items-center gap-2 bg-blood px-3 py-2 text-ice transition-colors hover:bg-ice hover:text-ink" aria-label={`Carrello, ${ready ? count : 0} articoli`}>
      Carrello <span className="min-w-5 bg-ink px-1 text-center">{ready ? count : 0}</span>
    </Link>
  );
}
