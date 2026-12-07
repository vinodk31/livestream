import type { EmailMessage } from "./index";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#171717">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#fff;border-radius:12px;padding:32px">
<tr><td>
<p style="margin:0 0 24px;font-weight:700;font-size:18px">● InstantLive</p>
<h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(title)}</h1>
${bodyHtml}
</td></tr></table>
<p style="color:#737373;font-size:12px;margin-top:16px">You received this because of activity on your InstantLive account.</p>
</td></tr></table></body></html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="background:#171717;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">${escapeHtml(label)}</a></p>
<p style="font-size:13px;color:#525252">Or paste this link into your browser:<br><span style="word-break:break-all">${escapeHtml(href)}</span></p>`;
}

function codeBlock(code: string): string {
  return `<p style="margin:24px 0;font-size:32px;font-weight:700;letter-spacing:8px;font-family:ui-monospace,Menlo,Consolas,monospace">${escapeHtml(code)}</p>`;
}

export function verifyEmailMessage(to: string, name: string, code: string): EmailMessage {
  return {
    to,
    subject: `${code} is your InstantLive verification code`,
    html: layout(
      "Confirm your email",
      `<p>Hi ${escapeHtml(name)}, enter this code in InstantLive to confirm your email:</p>${codeBlock(code)}<p style="font-size:13px;color:#525252">The code expires in 15 minutes. If you didn't sign up, you can ignore this email.</p>`,
    ),
    text: `Hi ${name},\n\nYour InstantLive verification code is: ${code}\n\nIt expires in 15 minutes. If you didn't sign up, ignore this email.`,
  };
}

export function resetPasswordMessage(to: string, name: string, code: string): EmailMessage {
  return {
    to,
    subject: `${code} is your InstantLive password reset code`,
    html: layout(
      "Reset your password",
      `<p>Hi ${escapeHtml(name)}, enter this code in InstantLive to choose a new password:</p>${codeBlock(code)}<p style="font-size:13px;color:#525252">The code expires in 15 minutes. If you didn't ask for this, you can ignore this email: your password won't change.</p>`,
    ),
    text: `Hi ${name},\n\nYour InstantLive password reset code is: ${code}\n\nIt expires in 15 minutes. If you didn't ask for this, ignore this email.`,
  };
}

export function passwordChangedMessage(to: string, name: string): EmailMessage {
  return {
    to,
    subject: "Your InstantLive password was changed",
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
      `<p>${escapeHtml(hi)} ${escapeHtml(opts.hostName)} invited you to watch live on InstantLive.</p>${w.html}
<p style="font-size:13px;color:#525252">No account or app needed. This link is just for you. Please don't share it.</p>
${button(opts.link, "Watch the stream")}${
        opts.googleCalendarUrl
          ? `<p style="font-size:13px"><a href="${escapeHtml(opts.googleCalendarUrl)}">Add to Google Calendar</a> · or open the attached invite.ics</p>`
          : ""
      }`,
    ),
    text: `${hi}\n\n${opts.hostName} invited you to watch "${opts.title}" live on InstantLive.\n${w.text}\nYour personal link (please don't share it):\n${opts.link}\n\nNo account or app needed.`,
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
      `<p>${escapeHtml(opts.inviterName)} invited you to help run <strong>${escapeHtml(opts.title)}</strong> on InstantLive: open the studio, go live and moderate the chat.</p>${button(opts.link, "Accept invitation")}<p style="font-size:13px;color:#525252">You'll sign in or create a free account with this email address.</p>`,
    ),
    text: `${opts.inviterName} invited you to co-host "${opts.title}" on InstantLive.\n\nAccept: ${opts.link}\n\nSign in or create a free account with this email address.`,
  };
}

export function accountInviteMessage(opts: { to: string; inviterName: string; link: string }): EmailMessage {
  return {
    to: opts.to,
    subject: `${opts.inviterName} invited you to InstantLive`,
    html: layout(
      "Go live with one link",
      `<p>${escapeHtml(opts.inviterName)} thinks you'd like InstantLive: start a live stream from your browser and share a link. Viewers just click and watch. No app, no sign-up.</p>${button(opts.link, "Create your free account")}`,
    ),
    text: `${opts.inviterName} invited you to InstantLive: go live from your browser and share one link.\n\nCreate your free account: ${opts.link}`,
  };
}
