"use client";

import Link from "next/link";
import { useCart } from "@sushi/web/client/cart";

export function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/carrello" className="bg-blood px-3 py-1 text-sm font-bold uppercase">
      Carrello{ready && count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
