import "server-only";
import Stripe from "stripe";
import { env } from "./env";

export function stripe(): Stripe | null {
  const key = env().stripeSecretKey;
  return key ? new Stripe(key) : null;
}
