import "server-only";

function req(name: string, ...alts: string[]): string {
  for (const n of [name, ...alts]) {
    const v = process.env[n];
    if (v) return v;
  }
  throw new Error(`Variabile d'ambiente mancante: ${name}`);
}
const opt = (name: string) => process.env[name] || null;

/** Server-only configuration. Secret keys never reach the browser. */
export function env() {
  return {
    supabaseUrl: req("NEXT_PUBLIC_SUPABASE_URL"),
    supabasePublicKey: req("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    supabaseSecretKey: req("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"),
    siteUrl: (opt("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
    stripeSecretKey: opt("STRIPE_SECRET_KEY"),
    stripeWebhookSecret: opt("STRIPE_WEBHOOK_SECRET"),
    resendApiKey: opt("RESEND_API_KEY"),
    emailFrom: opt("EMAIL_FROM"),
  };
}
