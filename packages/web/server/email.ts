import "server-only";
import { env } from "./env";
import { adminDb } from "./supabase";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  kind: string;
  refId?: string;
  replyTo?: string | null;
}

export type EmailResult = { ok: true } | { ok: false; error: string };

/**
 * Sends a transactional email through Resend's HTTP API and records the outcome.
 * Without an API key nothing is sent and the result says so: the caller must
 * not tell the guest an email went out.
 */
export async function sendEmail(msg: EmailMessage): Promise<EmailResult> {
  const e = env();
  let result: EmailResult;
  if (!e.resendApiKey || !e.emailFrom) {
    result = { ok: false, error: "not_configured" };
  } else {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${e.resendApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: e.emailFrom,
          to: [msg.to],
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
          ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        }),
      });
      result = res.ok ? { ok: true } : { ok: false, error: `http_${res.status}: ${(await res.text()).slice(0, 300)}` };
    } catch (err) {
      result = { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }
  await adminDb()
    .from("email_log")
    .insert({ kind: msg.kind, recipient: msg.to, ref_id: msg.refId ?? null, ok: result.ok, error: result.ok ? null : result.error });
  return result;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Plain, readable layout that works in every mail client. */
export function layout(restaurantName: string, title: string, rows: [string, string][], paragraphs: string[], cta?: { label: string; url: string }) {
  const html = `<!doctype html><html lang="it"><body style="margin:0;background:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #ddd">
<tr><td style="padding:24px 28px;background:#111;color:#fff;font-size:20px;font-weight:bold">${esc(restaurantName)}</td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:22px">${esc(title)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 12px;line-height:1.5">${esc(p)}</p>`).join("")}
<table role="presentation" cellpadding="6" cellspacing="0" style="margin:16px 0;border-collapse:collapse;width:100%">
${rows.map(([k, v]) => `<tr><td style="border-bottom:1px solid #eee;color:#666;width:40%">${esc(k)}</td><td style="border-bottom:1px solid #eee"><strong>${esc(v)}</strong></td></tr>`).join("")}
</table>
${cta ? `<p style="margin:20px 0 0"><a href="${esc(cta.url)}" style="display:inline-block;padding:12px 18px;background:#111;color:#fff;text-decoration:none">${esc(cta.label)}</a></p>` : ""}
</td></tr></table></td></tr></table></body></html>`;
  const text = [title, "", ...paragraphs, "", ...rows.map(([k, v]) => `${k}: ${v}`), ...(cta ? ["", `${cta.label}: ${cta.url}`] : [])].join("\n");
  return { html, text };
}
