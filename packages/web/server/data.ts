import "server-only";
import { cache } from "react";
import type { CalendarConfig } from "@sushi/core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicDb } from "./supabase";
import {
  mapCategory, mapException, mapOpening, mapProduct, mapPromotion, mapRestaurant, mapSettings, mapTariff,
} from "./mappers";

function must<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`Lettura ${what} non riuscita: ${res.error.message}`);
  return res.data as T;
}

/** Restaurant info, settings and calendar. */
export async function loadBase(db: SupabaseClient) {
  const [rest, sett, hours, exc] = await Promise.all([
    db.from("restaurant").select("*").eq("id", 1).single(),
    db.from("settings").select("*").eq("id", 1).single(),
    db.from("opening_hours").select("*"),
    db.from("calendar_exceptions").select("*").order("start_date"),
  ]);
  const settings = mapSettings(must(sett, "impostazioni"));
  const calendar: CalendarConfig = {
    openingHours: must(hours, "orari").map(mapOpening),
    exceptions: must(exc, "calendario").map(mapException),
    ...settings.calendarFlags,
  };
  return { restaurant: mapRestaurant(must(rest, "ristorante")), settings, calendar };
}

/** Everything a public page needs, read with visitor permissions. Cached per request. */
export const getSiteData = cache(async () => {
  const db = publicDb();
  const [base, cats, prods, tariffs, promos] = await Promise.all([
    loadBase(db),
    db.from("categories").select("*").order("position"),
    db.from("products").select("*, product_variants(*)").order("position"),
    db.from("ayce_tariffs").select("*"),
    db.from("promotions").select("*"),
  ]);
  return {
    ...base,
    categories: must(cats, "categorie").map(mapCategory),
    products: must(prods, "prodotti").map(mapProduct),
    tariffs: must(tariffs, "tariffe").map(mapTariff),
    promotions: must(promos, "promozioni").map(mapPromotion),
  };
});

export type SiteData = Awaited<ReturnType<typeof getSiteData>>;
