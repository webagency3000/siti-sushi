import "server-only";
import {
  BOOKING_ERROR_MESSAGE, addDays, availableSlots, bookingRequestSchema, checkBooking, nowIn,
  type ExistingBooking, type ISODate, type Slot,
} from "@sushi/core";
import { adminDb } from "./supabase";
import { loadBase } from "./data";
import { env } from "./env";
import { layout, sendEmail } from "./email";
import { fullAddress, longDate } from "./format";

async function loadExisting(from: ISODate, to: ISODate): Promise<ExistingBooking[]> {
  const { data, error } = await adminDb().rpc("booking_load", { p_from: from, p_to: to });
  if (error) throw new Error(error.message);
  return (data as { booking_date: string; booking_time: string; party_size: number; duration_min: number; status: ExistingBooking["status"] }[]).map(
    (r) => ({ date: r.booking_date, time: r.booking_time.slice(0, 5), partySize: r.party_size, durationMin: r.duration_min, status: r.status }),
  );
}

export async function getBookingAvailability(date: ISODate, partySize: number): Promise<{ slots: Slot[]; closed: boolean }> {
  const { settings, calendar } = await loadBase(adminDb());
  const now = nowIn(settings.timezone);
  const existing = await loadExisting(date, date);
  const slots = availableSlots(date, partySize, calendar, settings.booking, existing, now);
  return { slots, closed: slots.length === 0 };
}

export type BookingResult =
  | { ok: true; id: string; emailSent: boolean }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function submitBooking(input: unknown): Promise<BookingResult> {
  const parsed = bookingRequestSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Controlla i campi evidenziati.", fieldErrors };
  }
  const req = parsed.data;
  if (req.website) return { ok: false, error: "Richiesta non valida." }; // bot

  const db = adminDb();
  const { restaurant, settings, calendar } = await loadBase(db);
  const now = nowIn(settings.timezone);
  const existing = await loadExisting(req.date, addDays(req.date, 0));
  const err = checkBooking(req, calendar, settings.booking, existing, now);
  if (err) return { ok: false, error: BOOKING_ERROR_MESSAGE[err] };

  const { data, error } = await db.rpc("create_booking", {
    p_date: req.date, p_time: req.time, p_party: req.partySize,
    p_first: req.firstName, p_last: req.lastName, p_email: req.email, p_phone: req.phone, p_notes: req.notes,
  });
  if (error) {
    if (error.message === "full") return { ok: false, error: BOOKING_ERROR_MESSAGE.full };
    if (error.message === "duplicate")
      return { ok: false, error: "Risulta già una tua prenotazione per questa data e fascia oraria. Per modificarla contattaci." };
    throw new Error(error.message);
  }
  const row = (data as { id: string; cancel_token: string }[])[0]!;

  const cancelUrl = `${env().siteUrl}/prenota/annulla?token=${row.cancel_token}`;
  const details: [string, string][] = [
    ["Data", longDate(req.date)],
    ["Orario", req.time],
    ["Persone", String(req.partySize)],
    ["Nome", `${req.firstName} ${req.lastName}`],
    ["Telefono", req.phone],
    ...(req.notes ? ([["Note", req.notes]] as [string, string][]) : []),
  ];
  const guest = layout(
    restaurant.name,
    "Prenotazione confermata",
    details,
    [
      `Grazie ${req.firstName}, ti aspettiamo da ${restaurant.name}, ${fullAddress(restaurant)}.`,
      `Puoi annullare online fino a ${settings.booking.cancelCutoffHours} ore prima.${restaurant.phone ? ` Per modifiche chiama il ${restaurant.phone}.` : ""}`,
    ],
    { label: "Annulla prenotazione", url: cancelUrl },
  );
  const sent = await sendEmail({ to: req.email, subject: `Prenotazione confermata - ${restaurant.name}`, ...guest, kind: "booking_confirmation", refId: row.id, replyTo: restaurant.email });
  if (settings.notifyEmail) {
    const staff = layout(restaurant.name, "Nuova prenotazione online", [...details, ["Email", req.email]], []);
    await sendEmail({ to: settings.notifyEmail, subject: `Nuova prenotazione: ${req.date} ${req.time}, ${req.partySize} pers.`, ...staff, kind: "booking_notification", refId: row.id, replyTo: req.email });
  }
  return { ok: true, id: row.id, emailSent: sent.ok };
}

export async function cancelBooking(token: string): Promise<"cancelled" | "not_found" | "not_active" | "too_late"> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return "not_found";
  const { data, error } = await adminDb().rpc("cancel_booking_by_token", { p_token: token });
  if (error) throw new Error(error.message);
  return data as "cancelled" | "not_found" | "not_active" | "too_late";
}

export async function getBookingByToken(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data } = await adminDb()
    .from("bookings")
    .select("booking_date, booking_time, party_size, status, first_name")
    .eq("cancel_token", token)
    .maybeSingle();
  return data;
}
