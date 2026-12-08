"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * Takeaway cart kept in the browser. Names and prices here are for display only:
 * the server prices every order again from the database.
 */
export interface CartLine {
  key: string;
  productId: string;
  variantId: string | null;
  name: string;
  unitCents: number;
  quantity: number;
  notes?: string;
}

interface CartApi {
  lines: CartLine[];
  count: number;
  subtotalCents: number;
  ready: boolean;
  add: (l: Omit<CartLine, "key" | "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  setNotes: (key: string, notes: string) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartApi | null>(null);
const STORAGE_KEY = "sushi-cart-v1";

export function CartProvider({ children, maxQuantity = 30 }: { children: ReactNode; maxQuantity?: number }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {
      /* ignore corrupt storage */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const clamp = useCallback((q: number) => Math.max(1, Math.min(maxQuantity, Math.floor(q))), [maxQuantity]);

  const api = useMemo<CartApi>(
    () => ({
      lines,
      ready,
      count: lines.reduce((a, l) => a + l.quantity, 0),
      subtotalCents: lines.reduce((a, l) => a + l.unitCents * l.quantity, 0),
      add: (l, quantity = 1) =>
        setLines((prev) => {
          const key = `${l.productId}:${l.variantId ?? ""}`;
          const found = prev.find((x) => x.key === key);
          if (found) return prev.map((x) => (x.key === key ? { ...x, quantity: clamp(x.quantity + quantity) } : x));
          return [...prev, { ...l, key, quantity: clamp(quantity) }];
        }),
      setQuantity: (key, q) => setLines((prev) => (q <= 0 ? prev.filter((x) => x.key !== key) : prev.map((x) => (x.key === key ? { ...x, quantity: clamp(q) } : x)))),
      setNotes: (key, notes) => setLines((prev) => prev.map((x) => (x.key === key ? { ...x, notes: notes.slice(0, 200) } : x))),
      remove: (key) => setLines((prev) => prev.filter((x) => x.key !== key)),
      clear: () => setLines([]),
    }),
    [lines, ready, clamp],
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart deve stare dentro <CartProvider>");
  return c;
}
