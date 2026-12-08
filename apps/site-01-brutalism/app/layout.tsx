import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CartProvider } from "@sushi/web/client/cart";
import { ConsentProvider } from "@sushi/web/client/consent";
import { getSiteData } from "@sushi/web/server/data";
import { CookieBanner } from "@/components/CookieBanner";
import { MotionRoot } from "@/components/MotionRoot";
import "./fonts";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { restaurant: r } = await getSiteData();
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    metadataBase: new URL(base),
    title: { default: `${r.name} · ${r.cuisine} a ${r.city}`, template: `%s · ${r.name}` },
    description: `${r.name}: ${r.cuisine.toLowerCase()} a ${r.city}. Menu, prenotazione tavoli e ordini da asporto online.`,
    openGraph: { type: "website", locale: "it_IT", siteName: r.name },
  };
}

export const viewport: Viewport = { themeColor: "#090909", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it">
      <body className="min-h-screen antialiased">
        <ConsentProvider>
          <CartProvider>
            <MotionRoot>{children}</MotionRoot>
            <CookieBanner />
          </CartProvider>
        </ConsentProvider>
      </body>
    </html>
  );
}
