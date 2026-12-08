import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { userDb } from "./supabase";

/**
 * Link from the invitation / password-reset email. In Supabase, set the email
 * templates to: {{ .SiteURL }}/admin/auth/confirm?token_hash={{ .TokenHash }}&type=invite
 * (type=recovery for the reset template).
 */
export async function confirmEmailLink(req: NextRequest) {
  const u = req.nextUrl;
  const tokenHash = u.searchParams.get("token_hash");
  const type = u.searchParams.get("type") as EmailOtpType | null;
  if (tokenHash && type) {
    const db = await userDb();
    const { error } = await db.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL("/admin/password", u.origin));
  }
  return NextResponse.redirect(new URL("/admin/login?errore=1", u.origin));
}
