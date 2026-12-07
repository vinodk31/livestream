import type { EmailMessage } from "./index";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

// Brand colours, inlined because email clients ignore stylesheets. Gradients fall back to the solid colour.
const EMBER = "#f97316";
const LIVE = "#dc2626";
const INK = "#1c1917";
const MUTED = "#57534e";
const SERIF = "Georgia,'Times New Roman',serif";

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><head><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head><body style="margin:0;background:#faf7f2;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:${INK};line-height:1.55">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf7f2"><tr><td align="center" style="padding:36px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 18px;font-weight:700;font-size:17px;letter-spacing:-0.2px">
<span style="display:inline-block;width:18px;height:18px;border-radius:6px;vertical-align:-3px;margin-right:6px;background:${EMBER};background-image:linear-gradient(160deg,#fbbf24,${EMBER} 55%,#ef4444)"></span>HearthLive
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #eee6da;border-radius:18px;overflow:hidden">
<div style="height:4px;background:${EMBER};background-image:linear-gradient(90deg,#ef4444,${EMBER},#fbbf24)"></div>
<div style="padding:32px 32px 28px">
<h1 style="margin:0 0 16px;font-family:${SERIF};font-weight:400;font-style:italic;font-size:28px;line-height:1.2;color:${INK}">${escapeHtml(title)}</h1>
${bodyHtml}
</div>
</td></tr>
<tr><td style="padding:18px 4px 0;color:#8a817a;font-size:12px">
You received this because of activity on your HearthLive account.<br>HearthLive · Go live. Share a link. Everyone&#39;s there.
</td></tr>
</table>
</td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:26px 0"><a href="${escapeHtml(href)}" style="background:${LIVE};color:#ffffff;text-decoration:none;padding:13px 24px;border-radius:999px;display:inline-block;font-weight:600">${escapeHtml(label)}</a></p>
<p style="font-size:13px;color:${MUTED}">Or paste this link into your browser:<br><span style="word-break:break-all">${escapeHtml(href)}</span></p>`;
}

function codeBlock(code: string): string {
  return `<p style="margin:24px 0;padding:16px 0;text-align:center;background:#faf7f2;border:1px solid #eee6da;border-radius:14px;font-size:32px;font-weight:700;letter-spacing:10px;font-family:ui-monospace,Menlo,Consolas,monospace;color:${INK}">${escapeHtml(code)}</p>`;
}

export function verifyEmailMessage(to: string, name: string, code: string): EmailMessage {
  return {
    to,
    subject: `${code} is your HearthLive verification code`,
    html: layout(
      "Confirm your email",
      `<p>Hi ${escapeHtml(name)}, enter this code in HearthLive to confirm your email:</p>${codeBlock(code)}<p style="font-size:13px;color:${MUTED}">The code expires in 15 minutes. If you didn't sign up, you can ignore this email.</p>`,
    ),
    text: `Hi ${name},\n\nYour HearthLive verification code is: ${code}\n\nIt expires in 15 minutes. If you didn't sign up, ignore this email.`,
  };
}

export function resetPasswordMessage(to: string, name: string, code: string): EmailMessage {
  return {
    to,
    subject: `${code} is your HearthLive password reset code`,
    html: layout(
      "Reset your password",
      `<p>Hi ${escapeHtml(name)}, enter this code in HearthLive to choose a new password:</p>${codeBlock(code)}<p style="font-size:13px;color:${MUTED}">The code expires in 15 minutes. If you didn't ask for this, you can ignore this email: your password won't change.</p>`,
    ),
    text: `Hi ${name},\n\nYour HearthLive password reset code is: ${code}\n\nIt expires in 15 minutes. If you didn't ask for this, ignore this email.`,
  };
}

export function passwordChangedMessage(to: string, name: string): EmailMessage {
  return {
    to,
    subject: "Your HearthLive password was changed",
    html: layout(
      "Password changed",
      `<p>Hi ${escapeHtml(name)}, your password was just changed and all other sessions were signed out.</p><p>If this wasn't you, reset your password immediately.</p>`,
    ),
    text: `Hi ${name},\n\nYour password was just changed and all other sessions were signed out. If this wasn't you, reset your password immediately.`,
  };
}

// ---------- Invites ----------

function whenLine(when: string | null): { html: string; text: string } {
  return when
    ? { html: `<p style="margin:0 0 8px"><strong>When:</strong> ${escapeHtml(when)}</p>`, text: `When: ${when}\n` }
    : { html: "", text: "" };
}

export function guestInviteMessage(opts: {
  to: string;
  guestName: string | null;
  hostName: string;
  title: string;
  link: string;
  when: string | null;
  googleCalendarUrl: string | null;
  ics: string | null;
}): EmailMessage {
  const hi = opts.guestName ? `Hi ${opts.guestName},` : "Hi,";
  const w = whenLine(opts.when);
  return {
    to: opts.to,
    subject: `${opts.hostName} invited you to watch \u201c${opts.title}\u201d`,
    html: layout(
      opts.title,
      `<p>${escapeHtml(hi)} ${escapeHtml(opts.hostName)} invited you to watch live on HearthLive.</p>${w.html}
<p style="font-size:13px;color:${MUTED}">No account or app needed. This link is just for you. Please don't share it.</p>
${button(opts.link, "Watch the stream")}${
        opts.googleCalendarUrl
          ? `<p style="font-size:13px"><a href="${escapeHtml(opts.googleCalendarUrl)}" style="color:${LIVE}">Add to Google Calendar</a> · or open the attached invite.ics</p>`
          : ""
      }`,
    ),
    text: `${hi}\n\n${opts.hostName} invited you to watch "${opts.title}" live on HearthLive.\n${w.text}\nYour personal link (please don't share it):\n${opts.link}\n\nNo account or app needed.`,
    attachments: opts.ics ? [{ filename: "invite.ics", content: opts.ics, contentType: "text/calendar; method=PUBLISH" }] : undefined,
  };
}

export function liveNowMessage(opts: { to: string; hostName: string; title: string; link: string }): EmailMessage {
  return {
    to: opts.to,
    subject: `\ud83d\udd34 Live now: ${opts.title}`,
    html: layout(
      `${opts.title} is live`,
      `<p>${escapeHtml(opts.hostName)} just went live. Tap below to watch. No account needed.</p>${button(opts.link, "Watch now")}`,
    ),
    text: `${opts.hostName} just went live: "${opts.title}"\n\nWatch now: ${opts.link}`,
  };
}

export function cohostInviteMessage(opts: { to: string; inviterName: string; title: string; link: string }): EmailMessage {
  return {
    to: opts.to,
    subject: `${opts.inviterName} invited you to co-host \u201c${opts.title}\u201d`,
    html: layout(
      "You're invited to co-host",
      `<p>${escapeHtml(opts.inviterName)} invited you to help run <strong>${escapeHtml(opts.title)}</strong> on HearthLive: open the studio, go live and moderate the chat.</p>${button(opts.link, "Accept invitation")}<p style="font-size:13px;color:${MUTED}">You'll sign in or create a free account with this email address.</p>`,
    ),
    text: `${opts.inviterName} invited you to co-host "${opts.title}" on HearthLive.\n\nAccept: ${opts.link}\n\nSign in or create a free account with this email address.`,
  };
}

export function accountInviteMessage(opts: { to: string; inviterName: string; link: string }): EmailMessage {
  return {
    to: opts.to,
    subject: `${opts.inviterName} invited you to HearthLive`,
    html: layout(
      "Go live with one link",
      `<p>${escapeHtml(opts.inviterName)} thinks you'd like HearthLive: start a live stream from your browser and share a link. Viewers just click and watch. No app, no sign-up.</p>${button(opts.link, "Create your free account")}`,
    ),
    text: `${opts.inviterName} invited you to HearthLive: go live from your browser and share one link.\n\nCreate your free account: ${opts.link}`,
  };
}
