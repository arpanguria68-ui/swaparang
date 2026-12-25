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

// The look every email shares: white, black button, the logo's two bars. Tables and inline styles, no images: that is
// what mail apps keep.
const font = "font-family:Gabarito,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const table = `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;"`;
const gap = (px: number) => `<tr><td style="height:${px}px;line-height:${px}px;font-size:1px;">&nbsp;</td></tr>`;
const row = (body: string, style = "color:#111827;font-size:17px;", side = 32) => `<tr><td style="${font}padding:0 ${side}px;line-height:1.5;${style}">${body}</td></tr>`;
const small = "color:#586174;font-size:14px;";
const bar = (colour: string, corners: string) => `<tr><td style="width:26px;height:8px;line-height:8px;font-size:1px;background:${colour};border-radius:${corners};">&nbsp;</td></tr>`;

function emailPage(o: { title: string; preview: string; intro: string; button: string; link: string; note: string; middle?: string; ignore: string; base: string }) {
  const href = escapeHtml(o.link);
  const base = escapeHtml(o.base);
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="color-scheme" content="light" /><title>${o.title}</title></head>
<body style="margin:0;padding:0;background:#f1f3f7;">
<div style="display:none;max-height:0;overflow:hidden;">${o.preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3f7;"><tr><td align="center" style="padding:28px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;max-width:560px;background:#ffffff;border-radius:36px;text-align:left;">
${gap(36)}
${row(`${table}><tr><td style="padding-right:10px;">${table}>${bar("#2f55d4", "8px 8px 8px 0")}${gap(3)}${bar("#111827", "8px 0 8px 8px")}</table></td><td style="${font}font-size:22px;font-weight:600;letter-spacing:-0.4px;color:#111827;">swaparang</td></tr></table>`)}
${gap(32)}
${row(`<h1 style="margin:0;font-size:38px;line-height:1.05;letter-spacing:-1.1px;font-weight:600;color:#111827;">${o.title}</h1><p style="margin:12px 0 0;">${o.intro}</p>`)}
${gap(24)}
${row(`${table}><tr><td style="background:#111827;border-radius:99px;"><a href="${href}" style="display:inline-block;padding:15px 30px;${font}font-size:17px;font-weight:600;color:#ffffff;text-decoration:none;">${o.button}</a></td></tr></table>`)}
${gap(14)}
${row(o.note, "color:#586174;font-size:15px;")}
${gap(o.middle ? 32 : 28)}
${o.middle ? `${o.middle}\n` : ""}${row(`Button not working? Paste this into your browser:<br /><a href="${href}" style="color:#2f55d4;word-break:break-all;">${href}</a>`, small)}
${gap(16)}
${row(`${o.ignore}<br /><a href="${base}/terms" style="color:#586174;">Terms</a> &nbsp; <a href="${base}/privacy" style="color:#586174;">Privacy</a>`, small)}
${gap(36)}
</table>
</td></tr></table>
</body>
</html>`;
}

/** The invite. The two slabs show a name swapped and restored. */
export function inviteEmail(o: { to: string; base: string; code: string; username: string; hours: number; monthlyLimit?: number; google?: boolean }) {
  const link = `${o.base}/invite#${o.code}`;
  const calls = o.monthlyLimit ? `Your account includes ${o.monthlyLimit} calls a month.` : "";
  const how = o.google ? "Continue with Google or set a password" : "Set your password";
  const slab = (label: string, who: string, bg: string, pill: string) =>
    `<tr><td style="${font}padding:18px 26px;background:${bg};border-radius:28px;color:#ffffff;line-height:1.5;"><span style="font-size:15px;">${label}</span><br /><span style="font-size:20px;">Reminder for <span style="background:${pill};color:#111827;border-radius:99px;padding:2px 12px;white-space:nowrap;">${who}</span></span></td></tr>`;
  const text = `You asked for access to Swaparang, and it's ready.

${how} here (the link works once, for ${o.hours} hours):
${link}

Your username: ${o.username}
${calls ? `${calls}\n` : ""}
Didn't ask for this? Ignore this email.`;
  const html = emailPage({
    title: "Your account is ready",
    preview: `${how}. The link works once, for ${o.hours} hours.`,
    intro: "Give AI the work. Keep the private data.",
    button: o.google ? "Set up your account" : how,
    link,
    note: `Your username is <strong style="font-weight:600;color:#111827;">${escapeHtml(o.username)}</strong>. The link works once, for ${o.hours} hours.${calls ? ` ${calls}` : ""}`,
    middle: `${row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;">${slab("The AI writes", "Ella Ashby", "#2f55d4", "#dbe5ff")}${gap(8)}${slab("You read", "Emily Carter", "#111827", "#ffffff")}</table>`, "", 16)}
${gap(28)}
${row(`<strong style="font-weight:600;">Try it first</strong><br />Open Playground and write a message with a made-up name.`)}
${gap(28)}`,
    ignore: "Didn't ask for this? Ignore this email.",
    base: o.base
  });
  return { to: o.to, subject: "Your Swaparang account is ready", text, html };
}

/** The link someone who forgot their password asked for */
export function resetEmail(o: { to: string; base: string; code: string; username: string; minutes: number }) {
  const link = `${o.base}/forgot#${o.code}`;
  const ignore = "Didn't ask for this? Ignore this email: your password stays as it is.";
  const text = `Choose a new password for Swaparang here (the link works once, for ${o.minutes} minutes):
${link}

Your username: ${o.username}

${ignore}`;
  const html = emailPage({
    title: "Choose a new password",
    preview: `The link works once, for ${o.minutes} minutes.`,
    intro: "You asked for a new Swaparang password.",
    button: "Choose a new password",
    link,
    note: `Your username is <strong style="font-weight:600;color:#111827;">${escapeHtml(o.username)}</strong>. The link works once, for ${o.minutes} minutes.`,
    ignore,
    base: o.base
  });
  return { to: o.to, subject: "Choose a new Swaparang password", text, html };
}
