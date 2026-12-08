import "server-only";
import {
  checkPickup, nowIn, orderRequestSchema, pickupSlots, priceCart,
  type CartError, type ISODate, type PickupSlot, type SlotLoad,
} from "@sushi/core";
import { adminDb } from "./supabase";
import { loadBase } from "./data";
import { mapProduct, mapPromotion } from "./mappers";
import { stripe } from "./stripe";
import { env } from "./env";
import { layout, sendEmail } from "./email";
import { euro, fullAddress, longDate } from "./format";

async function slotLoad(date: ISODate): Promise<SlotLoad> {
  const { data, error } = await adminDb().rpc("pickup_load", { p_date: date });
  if (error) throw new Error(error.message);
  return Object.fromEntries((data as { pickup_time: string; orders: number }[]).map((r) => [r.pickup_time.slice(0, 5), r.orders]));
}

export async function getPickupSlots(date: ISODate): Promise<PickupSlot[]> {
  const { settings, calendar } = await loadBase(adminDb());
  return pickupSlots(date, calendar, settings.pickup, await slotLoad(date), nowIn(settings.timezone));
}

function cartErrorText(e: CartError): string {
  switch (e.type) {
    case "empty": return "Il carrello è vuoto.";
    case "unknown_product": return "Un prodotto nel carrello non esiste più. Rimuovilo e riprova.";
    case "unavailable": return `"${e.name}" al momento non è disponibile.`;
    case "bad_quantity": return `Quantità non valida per "${e.name}".`;
    case "bad_variant": return `Scegli una variante disponibile per "${e.name}".`;
    case "min_order": return `L'ordine minimo è ${euro(e.minOrderCents)}.`;
    case "bad_code": return "Il codice sconto non è valido o è scaduto.";
  }
}

export type OrderResult =
  | { ok: true; orderId: string; token: string; redirectUrl: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function submitOrder(input: unknown): Promise<OrderResult> {
  const parsed = orderRequestSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Controlla i campi evidenziati.", fieldErrors };
  }
  const req = parsed.data;
  if (req.website) return { ok: false, error: "Richiesta non valida." };

  const db = adminDb();
  const { restaurant, settings, calendar } = await loadBase(db);
  if (!settings.takeawayEnabled) return { ok: false, error: "Gli ordini online sono momentaneamente sospesi." };
  if (req.paymentMethod === "online" && !(settings.payOnlineEnabled && stripe()))
    return { ok: false, error: "Il pagamento online non è disponibile. Scegli il pagamento al ritiro." };
  if (req.paymentMethod === "on_pickup" && !settings.payAtPickupEnabled)
    return { ok: false, error: "Il pagamento al ritiro non è disponibile. Scegli il pagamento online." };

  const now = nowIn(settings.timezone);
  const pickupErr = checkPickup(req.pickupDate, req.pickupTime, calendar, settings.pickup, await slotLoad(req.pickupDate), now);
  if (pickupErr === "full") return { ok: false, error: "Questa fascia di ritiro è appena stata riempita. Scegline un'altra." };
  if (pickupErr) return { ok: false, error: "L'orario di ritiro scelto non è disponibile." };

  // Prices always come from the database, never from the browser.
  const ids = [...new Set(req.lines.map((l) => l.productId))];
  const [prods, promos] = await Promise.all([
    db.from("products").select("*, product_variants(*), categories!inner(visible)").in("id", ids),
    db.from("promotions").select("*"),
  ]);
  if (prods.error || promos.error) throw new Error((prods.error ?? promos.error)!.message);
  const products = prods.data
    .filter((r) => r.categories?.visible && (!r.is_demo || settings.showDemoData))
    .map(mapProduct);
  const priced = priceCart(req.lines, products, promos.data.map(mapPromotion), settings.ordering, { at: new Date(), code: req.promoCode });
  if (!priced.ok) return { ok: false, error: priced.errors.map(cartErrorText).join(" ") };
  const t = priced.totals;

  const { data, error } = await db.rpc("create_order", {
    p_order: {
      pickup_date: req.pickupDate, pickup_time: req.pickupTime, payment_method: req.paymentMethod,
      first_name: req.firstName, last_name: req.lastName, email: req.email, phone: req.phone, notes: req.notes,
      promo_code: t.orderPromotion?.code ?? null,
      subtotal_cents: t.subtotalCents, discount_cents: t.lineDiscountCents + t.orderDiscountCents,
      fees: t.fees, fees_cents: t.feesCents, total_cents: t.totalCents,
    },
    p_items: t.lines.map((l) => ({
      product_id: l.productId, variant_id: l.variantId, code: l.code, name: l.name, quantity: l.quantity,
      unit_cents: l.unitCents, discount_cents: l.discountCents, total_cents: l.totalCents, notes: l.notes ?? null,
    })),
  });
  if (error) {
    if (error.message === "slot_full") return { ok: false, error: "Questa fascia di ritiro è appena stata riempita. Scegline un'altra." };
    throw new Error(error.message);
  }
  const order = (data as { id: string; number: number; access_token: string }[])[0]!;
  const siteUrl = env().siteUrl;
  const confirmUrl = `${siteUrl}/ordine/${order.id}?t=${order.access_token}`;

  if (req.paymentMethod === "online") {
    const s = stripe()!;
    const session = await s.checkout.sessions.create({
      mode: "payment",
      locale: "it",
      customer_email: req.email,
      client_reference_id: order.id,
      metadata: { order_id: order.id, order_number: String(order.number) },
      payment_intent_data: { metadata: { order_id: order.id } },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: t.totalCents,
          product_data: { name: `Ordine n. ${order.number} - ${restaurant.name}`, description: `Ritiro ${longDate(req.pickupDate)} alle ${req.pickupTime}` },
        },
      }],
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      success_url: `${confirmUrl}&pagato=1`,
      cancel_url: `${siteUrl}/checkout?annullato=1`,
    });
    await db.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
    return { ok: true, orderId: order.id, token: order.access_token, redirectUrl: session.url! };
  }

  await sendOrderEmails(order.id);
  return { ok: true, orderId: order.id, token: order.access_token, redirectUrl: confirmUrl };
}

/** Confirmation to the guest and notification to the restaurant. Sent once the order is final. */
export async function sendOrderEmails(orderId: string): Promise<void> {
  const db = adminDb();
  const [{ restaurant, settings }, { data: o }] = await Promise.all([
    loadBase(db),
    db.from("orders").select("*, order_items(*)").eq("id", orderId).single(),
  ]);
  if (!o) return;
  const rows: [string, string][] = [
    ["Ordine", `n. ${o.number}`],
    ["Ritiro", `${longDate(o.pickup_date)} alle ${String(o.pickup_time).slice(0, 5)}`],
    ...(o.order_items as { quantity: number; name: string; total_cents: number }[]).map(
      (i) => [`${i.quantity} × ${i.name}`, euro(i.total_cents)] as [string, string],
    ),
    ...((o.fees as { name: string; amountCents: number }[]) ?? []).map((f) => [f.name, euro(f.amountCents)] as [string, string]),
    ...(o.discount_cents ? ([["Sconto", `-${euro(o.discount_cents)}`]] as [string, string][]) : []),
    ["Totale", euro(o.total_cents)],
    ["Pagamento", o.payment_method === "online" ? (o.payment_status === "paid" ? "Pagato online" : "Online (in attesa)") : "Al ritiro"],
  ];
  const url = `${env().siteUrl}/ordine/${o.id}?t=${o.access_token}`;
  const guest = layout(restaurant.name, "Ordine ricevuto", rows, [
    `Grazie ${o.first_name}, abbiamo ricevuto il tuo ordine da asporto.`,
    `Ritiro presso ${restaurant.name}, ${fullAddress(restaurant)}.`,
  ], { label: "Vedi l'ordine", url });
  await sendEmail({ to: o.email, subject: `Ordine n. ${o.number} ricevuto - ${restaurant.name}`, ...guest, kind: "order_confirmation", refId: o.id, replyTo: restaurant.email });
  if (settings.notifyEmail) {
    const staff = layout(restaurant.name, `Nuovo ordine n. ${o.number}`, [...rows, ["Cliente", `${o.first_name} ${o.last_name}`], ["Telefono", o.phone], ["Email", o.email], ...(o.notes ? ([["Note", o.notes]] as [string, string][]) : [])], []);
    await sendEmail({ to: settings.notifyEmail, subject: `Nuovo ordine n. ${o.number}: ritiro ${o.pickup_date} ${String(o.pickup_time).slice(0, 5)}`, ...staff, kind: "order_notification", refId: o.id, replyTo: o.email });
  }
}

/** The guest's view of their order, protected by the secret token in the link. */
export async function getOrderForGuest(id: string, token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data } = await adminDb()
    .from("orders")
    .select("id, number, status, payment_method, payment_status, pickup_date, pickup_time, first_name, subtotal_cents, discount_cents, fees, fees_cents, total_cents, notes, order_items(name, quantity, total_cents)")
    .eq("id", id)
    .eq("access_token", token)
    .maybeSingle();
  return data;
}

/** Stripe webhook: verifies the signature, then marks the order paid or expired. */
export async function handleStripeWebhook(rawBody: string, signature: string | null): Promise<{ status: number; body: string }> {
  const s = stripe();
  const secret = env().stripeWebhookSecret;
  if (!s || !secret) return { status: 503, body: "stripe non configurato" };
  if (!signature) return { status: 400, body: "firma mancante" };
  let event;
  try {
    event = s.webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    return { status: 400, body: "firma non valida" };
  }
  const db = adminDb();
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    if (session.payment_status === "paid") {
      const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
      const { data: before } = await db.from("orders").select("payment_status").eq("stripe_session_id", session.id).maybeSingle();
      const { data: id, error } = await db.rpc("mark_order_paid", { p_session: session.id, p_payment_intent: pi });
      if (error) return { status: 500, body: error.message };
      if (id && before?.payment_status !== "paid") await sendOrderEmails(id as string);
    }
  } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object;
    await db
      .from("orders")
      .update({ status: "cancelled", payment_status: event.type === "checkout.session.expired" ? "unpaid" : "failed" })
      .eq("stripe_session_id", session.id)
      .eq("status", "pending_payment");
  }
  return { status: 200, body: "ok" };
}
