// SPDX-License-Identifier: AGPL-3.0-only
// The emails Swaparang sends, through Resend (https://resend.com): invites, and word to an admin that someone is
// waiting for access. Off until both settings are there.

export type SendEmail = (mail: { to: string; subject: string; text: string; html?: string }) => Promise<void>;

export function resendFromEnv(env: NodeJS.ProcessEnv = process.env, fetchImpl: typeof fetch = fetch): SendEmail | undefined {
  const key = env.SWAPARANG_RESEND_API_KEY?.trim();
  const from = env.SWAPARANG_EMAIL_FROM?.trim();
  if (!key || !from) return undefined;
  return async (mail) => {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, ...mail, to: [mail.to] }),
      signal: AbortSignal.timeout(15_000)
    });
    if (!res.ok) {
      const reply = (await res.json().catch(() => ({}))) as { message?: unknown };
      throw new Error(`Resend refused the email (${res.status}${typeof reply.message === "string" ? `: ${reply.message.slice(0, 200)}` : ""}).`);
    }
  };
}

/**
 * Tells admins that people are waiting. The first request is emailed at once, later ones are gathered into one email
 * per half hour, so a flood of requests can't use up the sending allowance that invites need. Says how many, never
 * who: the list stays in the admin panel. A restart drops a gathered email; Home still shows the count.
 */
export function requestNotifier(o: { send: SendEmail; to: () => string[]; waiting: () => number; url: string; everyMs?: number }): () => void {
  let timer: NodeJS.Timeout | undefined;
  let more = false;
  const tell = () => {
    more = false;
    const n = o.waiting();
    const to = o.to();
    if (!n || !to.length) return; // nothing sent, so no quiet period either
    timer = setTimeout(() => {
      timer = undefined;
      if (more) tell();
    }, o.everyMs ?? 30 * 60_000);
    timer.unref();
    const who = n === 1 ? "1 person is" : `${n} people are`;
    for (const address of to)
      o.send({ to: address, subject: `${who} waiting for access to Swaparang`, text: `${who} waiting for access.\n\nSee who, and send the invite:\n${o.url}\n\nTo stop these emails, clear your address beside the requests on that page.` }).catch(() =>
        console.warn("[swaparang] An email about a new access request was not sent. The request is in the admin panel.")
      );
  };
  return () => {
    if (timer) more = true;
    else tell();
  };
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The invite, in the front page's blue, ink and square corners. Tables and inline styles, no images: that is what mail apps keep. */
export function inviteEmail(o: { to: string; base: string; code: string; username: string; hours: number; monthlyLimit?: number; google?: boolean }) {
  const link = `${o.base}/invite#${o.code}`;
  const calls = o.monthlyLimit ? `Your account includes ${o.monthlyLimit} calls a month.` : "";
  const href = escapeHtml(link);
  const how = o.google ? "Continue with Google or set a password" : "Set your password";
  const name = escapeHtml(o.username);
  const base = escapeHtml(o.base);
  const font = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const row = (body: string, pad: string) => `<tr><td style="${font}padding:${pad};color:#111827;font-size:16px;line-height:1.5;">${body}</td></tr>`;
  const step = (title: string, body: string) => `<p style="margin:0 0 12px;"><strong style="font-weight:600;">${title}</strong><br /><span style="color:#586174;">${body}</span></p>`;
  const swap = (label: string, value: string, bg: string) =>
    `<tr><td style="${font}padding:12px 16px;background:${bg};color:#111827;font-size:15px;line-height:1.5;"><span style="color:#586174;font-size:13px;">${label}</span><br />${value}</td></tr>`;
  const text = `You asked for access to Swaparang, and it's ready.

${how} here (the link works once, for ${o.hours} hours):
${link}

Your username: ${o.username}
${calls ? `${calls}\n` : ""}
Didn't ask for this? Ignore this email.`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="color-scheme" content="light" /><title>Your Swaparang account</title></head>
<body style="margin:0;padding:0;background:#f1f3f7;">
<div style="display:none;max-height:0;overflow:hidden;">${how}. The link works once, for ${o.hours} hours.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3f7;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;">
${row(`<span style="display:inline-block;background:#2f55d4;color:#ffffff;padding:6px 10px;font-weight:700;font-size:14px;letter-spacing:1px;">SWAPARANG</span>`, "28px 32px 0")}
${row(`<h1 style="margin:0;font-size:34px;line-height:1.1;letter-spacing:-1px;font-weight:600;">You're in.</h1><p style="margin:12px 0 0;font-size:18px;">Give AI the work. Keep the private data.</p>`, "28px 32px 0")}
${row(`<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#2f55d4;"><a href="${href}" style="display:inline-block;padding:14px 28px;${font}font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">${o.google ? "Set up your account" : how}</a></td></tr></table><p style="margin:12px 0 0;color:#586174;font-size:14px;">Your username is <strong style="color:#111827;">${name}</strong>. The link works once, for ${o.hours} hours.${calls ? ` ${calls}` : ""}</p>`, "24px 32px 0")}
${row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${swap("You write", "Remind Priya Sharma about Friday", "#dbe5ff")}${swap("The AI reads a stand-in, for example", "Remind Meera Nair about Friday", "#f1f3f7")}${swap("You get back", "Priya Sharma, restored in the reply", "#c9efd8")}</table>`, "28px 32px 0")}
${row(`${step("Try it first", "Open Playground and write a message with a made-up name or phone number.")}${step("Then connect your app", "Create a key under Access and point your AI app at Swaparang.")}`, "28px 32px 0")}
${row(`<p style="margin:0;color:#586174;font-size:13px;word-break:break-all;">Button not working? Paste this into your browser:<br /><a href="${href}" style="color:#2f55d4;">${href}</a></p>`, "16px 32px 0")}
${row(`<p style="margin:0;color:#586174;font-size:13px;">Didn't ask for this? Ignore this email.<br /><a href="${base}/terms" style="color:#586174;">Terms</a> &nbsp; <a href="${base}/privacy" style="color:#586174;">Privacy</a></p>`, "24px 32px 28px")}
</table>
</td></tr></table>
</body>
</html>`;
  return { to: o.to, subject: "Your Swaparang account is ready", text, html };
}
