import { z } from "zod";
import { isHHMM, isISODate } from "./dates";

const date = z.string().refine(isISODate, "Data non valida");
const time = z.string().refine(isHHMM, "Orario non valido");
const name = z.string().trim().min(1, "Campo obbligatorio").max(80);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()./-]{6,20}$/, "Numero di telefono non valido");
const email = z.string().trim().toLowerCase().email("Email non valida").max(160);

export const bookingRequestSchema = z.object({
  date,
  time,
  partySize: z.coerce.number().int().min(1).max(50),
  firstName: name,
  lastName: name,
  phone,
  email,
  notes: z.string().trim().max(500).optional().default(""),
  privacyAccepted: z.literal(true, { message: "Devi accettare l'informativa privacy" }),
  /** Honeypot: must stay empty. */
  website: z.string().max(0).optional(),
});
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

export const cartLineSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().default(null),
  quantity: z.coerce.number().int().min(1).max(99),
  notes: z.string().trim().max(200).optional(),
});

export const orderRequestSchema = z.object({
  lines: z.array(cartLineSchema).min(1).max(100),
  pickupDate: date,
  pickupTime: time,
  firstName: name,
  lastName: name,
  phone,
  email,
  notes: z.string().trim().max(500).optional().default(""),
  promoCode: z.string().trim().max(40).optional().nullable(),
  paymentMethod: z.enum(["online", "on_pickup"]),
  privacyAccepted: z.literal(true, { message: "Devi accettare l'informativa privacy" }),
  website: z.string().max(0).optional(),
});
export type OrderRequest = z.infer<typeof orderRequestSchema>;
