import "server-only";
import { isISODate } from "@sushi/core";
import { getBookingAvailability, submitBooking, cancelBooking } from "./bookings";
import { getPickupSlots, submitOrder, handleStripeWebhook } from "./orders";

/** Route handlers shared by every site. Each app re-exports them from app/api. */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

async function safe(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: "Si è verificato un errore. Riprova o contattaci telefonicamente." }, 500);
  }
}

async function body(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export const availability = (req: Request) =>
  safe(async () => {
    const u = new URL(req.url);
    const date = u.searchParams.get("date") ?? "";
    const party = Number(u.searchParams.get("party") ?? "2");
    if (!isISODate(date) || !Number.isInteger(party) || party < 1 || party > 50) return json({ ok: false, error: "Parametri non validi" }, 400);
    return json({ ok: true, ...(await getBookingAvailability(date, party)) });
  });

export const createBooking = (req: Request) =>
  safe(async () => {
    const r = await submitBooking(await body(req));
    return json(r, r.ok ? 201 : 422);
  });

export const cancelBookingRoute = (req: Request) =>
  safe(async () => {
    const b = (await body(req)) as { token?: string } | null;
    const result = await cancelBooking(String(b?.token ?? ""));
    return json({ ok: result === "cancelled", result }, result === "cancelled" ? 200 : 409);
  });

export const pickupSlotsRoute = (req: Request) =>
  safe(async () => {
    const date = new URL(req.url).searchParams.get("date") ?? "";
    if (!isISODate(date)) return json({ ok: false, error: "Data non valida" }, 400);
    return json({ ok: true, slots: await getPickupSlots(date) });
  });

export const createOrder = (req: Request) =>
  safe(async () => {
    const r = await submitOrder(await body(req));
    return json(r, r.ok ? 201 : 422);
  });

export const stripeWebhook = (req: Request) =>
  safe(async () => {
    const r = await handleStripeWebhook(await req.text(), req.headers.get("stripe-signature"));
    return new Response(r.body, { status: r.status });
  });
