// SPDX-License-Identifier: AGPL-3.0-only
// The one email Swaparang sends: an invite, through Resend (https://resend.com). Off until both settings are there.

export type SendEmail = (mail: { to: string; subject: string; text: string }) => Promise<void>;

export function resendFromEnv(env: NodeJS.ProcessEnv = process.env, fetchImpl: typeof fetch = fetch): SendEmail | undefined {
  const key = env.SWAPARANG_RESEND_API_KEY?.trim();
  const from = env.SWAPARANG_EMAIL_FROM?.trim();
  if (!key || !from) return undefined;
  return async ({ to, subject, text }) => {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text }),
      signal: AbortSignal.timeout(15_000)
    });
    if (!res.ok) {
      const reply = (await res.json().catch(() => ({}))) as { message?: unknown };
      throw new Error(`Resend refused the email (${res.status}${typeof reply.message === "string" ? `: ${reply.message.slice(0, 200)}` : ""}).`);
    }
  };
}
