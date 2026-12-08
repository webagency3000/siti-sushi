import type { AyceTariff, BookingSettings, CalendarConfig, OpeningSlot, PickupSettings } from "../src";

// Ponte Rosso: 11:30-14:30 and 18:30-22:30, closed on Tuesday.
export const hours: OpeningSlot[] = [0, 1, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, service: "lunch" as const, opens: "11:30", closes: "14:30" },
  { weekday, service: "dinner" as const, opens: "18:30", closes: "22:30" },
]);

export const cal: CalendarConfig = { openingHours: hours, exceptions: [] };

export const booking: BookingSettings = {
  enabled: true,
  slotIntervalMin: 30,
  turnDurationMin: 90,
  maxConcurrentCovers: 20,
  maxPartySize: 10,
  minAdvanceMin: 60,
  maxAdvanceDays: 60,
  lastSeatingBeforeCloseMin: 60,
  cancelCutoffHours: 2,
};

export const pickup: PickupSettings = {
  enabled: true,
  slotIntervalMin: 15,
  prepMinutes: 30,
  maxOrdersPerSlot: 3,
  maxAdvanceDays: 2,
  firstPickupAfterOpenMin: 15,
  lastPickupBeforeCloseMin: 15,
};

const t = (service: "lunch" | "dinner", dayType: "weekday" | "holiday", adult: number): AyceTariff => ({
  service,
  dayType,
  adultPriceCents: adult,
  childBands: [
    { label: "Bambini 0-3 anni", minAge: 0, maxAge: 3, priceCents: 0 },
    { label: "Bambini 4-10 anni", minAge: 4, maxAge: 10, priceCents: Math.round(adult / 2) },
  ],
  supplements: [{ name: "Dessert", priceCents: 300, perPerson: true, optional: true }],
  coverChargeCents: 150,
  drinksIncluded: false,
  dessertIncluded: false,
  conditions: "",
  active: true,
});

// Demo values for tests only.
export const tariffs: AyceTariff[] = [t("lunch", "weekday", 1500), t("dinner", "weekday", 2500), t("lunch", "holiday", 1800), t("dinner", "holiday", 2800)];
