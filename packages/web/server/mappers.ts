import type {
  AyceTariff, CalendarConfig, CalendarException, Category, OpeningSlot, Product, Promotion,
  BookingSettings, PickupSettings, OrderSettings,
} from "@sushi/core";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const hhmm = (t: string) => t.slice(0, 5);

export function mapCategory(r: Row): Category {
  return { id: r.id, name: r.name, slug: r.slug, description: r.description, position: r.position, visible: r.visible };
}

export function mapProduct(r: Row): Product {
  return {
    id: r.id,
    code: r.code,
    categoryId: r.category_id,
    name: r.name,
    description: r.description,
    imageUrl: r.image_url,
    ingredients: r.ingredients ?? [],
    allergens: r.allergens ?? [],
    pieces: r.pieces,
    priceCents: r.price_cents,
    variants: ((r.product_variants ?? []) as Row[])
      .sort((a, b) => a.position - b.position)
      .map((v) => ({ id: v.id, name: v.name, priceCents: v.price_cents, available: v.available })),
    available: r.available,
    visible: r.visible,
    takeaway: r.takeaway,
    isBox: r.is_box,
    vegetarian: r.vegetarian,
    spicy: r.spicy,
    isDemo: r.is_demo,
    position: r.position,
  };
}

export function mapPromotion(r: Row): Promotion {
  return {
    id: r.id, name: r.name, scope: r.scope, targetId: r.target_id, kind: r.kind, value: r.value,
    minSubtotalCents: r.min_subtotal_cents, code: r.code, startsAt: r.starts_at, endsAt: r.ends_at,
    active: r.active, label: r.label,
  };
}

export function mapTariff(r: Row): AyceTariff {
  return {
    service: r.service, dayType: r.day_type, adultPriceCents: r.adult_price_cents,
    childBands: r.child_bands ?? [], supplements: r.supplements ?? [], coverChargeCents: r.cover_charge_cents,
    drinksIncluded: r.drinks_included, dessertIncluded: r.dessert_included, conditions: r.conditions, active: r.active,
  };
}

export function mapOpening(r: Row): OpeningSlot {
  return { weekday: r.weekday, service: r.service, opens: hhmm(r.opens), closes: hhmm(r.closes) };
}

export function mapException(r: Row): CalendarException {
  return {
    startDate: r.start_date, endDate: r.end_date, label: r.label, closed: r.closed, dayType: r.day_type,
    hours: r.hours ? (r.hours as Row[]).map((h) => ({ service: h.service, opens: hhmm(h.opens), closes: hhmm(h.closes) })) : null,
  };
}

export interface Restaurant {
  name: string; tagline: string; about: string; cuisine: string;
  addressLine: string; postalCode: string; city: string; province: string; country: string;
  latitude: number | null; longitude: number | null;
  phone: string | null; whatsapp: string | null; instagram: string | null; facebook: string | null; email: string | null;
  legalName: string | null; vatNumber: string | null;
  heroImageUrl: string | null; aboutImageUrl: string | null;
}

export function mapRestaurant(r: Row): Restaurant {
  return {
    name: r.name, tagline: r.tagline, about: r.about, cuisine: r.cuisine,
    addressLine: r.address_line, postalCode: r.postal_code, city: r.city, province: r.province, country: r.country,
    latitude: r.latitude, longitude: r.longitude, phone: r.phone, whatsapp: r.whatsapp, instagram: r.instagram,
    facebook: r.facebook, email: r.email, legalName: r.legal_name, vatNumber: r.vat_number,
    heroImageUrl: r.hero_image_url ?? null, aboutImageUrl: r.about_image_url ?? null,
  };
}

export interface SiteSettings {
  timezone: string;
  ayceEnabled: boolean;
  bookingEnabled: boolean;
  takeawayEnabled: boolean;
  payOnlineEnabled: boolean;
  payAtPickupEnabled: boolean;
  showDemoData: boolean;
  booking: BookingSettings;
  pickup: PickupSettings;
  ordering: OrderSettings;
  notifyEmail: string | null;
  calendarFlags: Pick<CalendarConfig, "weekendIsHoliday" | "nationalHolidays" | "includeSanFrancesco">;
}

export function mapSettings(r: Row): SiteSettings {
  return {
    timezone: r.timezone,
    ayceEnabled: r.ayce_enabled,
    bookingEnabled: r.booking_enabled,
    takeawayEnabled: r.takeaway_enabled,
    payOnlineEnabled: r.pay_online_enabled,
    payAtPickupEnabled: r.pay_at_pickup_enabled,
    showDemoData: r.show_demo_data,
    booking: { ...r.booking, enabled: r.booking_enabled },
    pickup: { ...r.pickup, enabled: r.takeaway_enabled },
    ordering: r.ordering,
    notifyEmail: r.notify_email,
    calendarFlags: {
      weekendIsHoliday: r.weekend_is_holiday,
      nationalHolidays: r.national_holidays,
      includeSanFrancesco: r.include_san_francesco,
    },
  };
}
