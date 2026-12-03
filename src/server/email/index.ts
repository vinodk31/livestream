import "server-only";
import { Resend } from "resend";
import { env } from "../env";

export type EmailAttachment = { filename: string; content: string; contentType?: string };
export type EmailMessage = { to: string; subject: string; html: string; text: string; attachments?: EmailAttachment[] };

let client: Resend | null | undefined;

function resend(): Resend | null {
  if (client === undefined) {
    client = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
  }
  return client;
}

/** Test hook: captures messages instead of sending. */
export const sentEmails: EmailMessage[] = [];

export async function sendEmail(message: EmailMessage): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    sentEmails.push(message);
    return;
  }
  const r = resend();
  if (!r) {
    if (env.isProd) {
      console.error("[email] RESEND_API_KEY is not set; email NOT sent:", message.subject);
      throw new Error("Email is not configured");
    } else {
      console.info(`\n[email:dev] To: ${message.to}\nSubject: ${message.subject}\n${message.text}\n`);
    }
    return;
  }
  const { error } = await r.emails.send({
    from: env.emailFrom,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    attachments: message.attachments?.map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.content).toString("base64"),
      contentType: a.contentType,
    })),
  });
  if (error) {
    console.error("[email] send failed", error);
    throw new Error("Failed to send email");
  }
}

/**
 * Sends many attachment-free emails efficiently (Resend batch, 100 per call).
 * Returns the recipients that failed so callers can record them.
 */
export async function sendEmailBatch(messages: EmailMessage[]): Promise<{ failed: string[] }> {
  if (messages.length === 0) return { failed: [] };
  if (process.env.NODE_ENV === "test") {
    sentEmails.push(...messages);
    return { failed: [] };
  }
  const r = resend();
  if (!r) {
    if (!env.isProd) {
      for (const m of messages) console.info(`\n[email:dev] To: ${m.to}\nSubject: ${m.subject}\n${m.text}\n`);
      return { failed: [] };
    }
    console.error("[email] RESEND_API_KEY is not set; batch NOT sent");
    return { failed: messages.map((m) => m.to) };
  }
  const failed: string[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const { error } = await r.batch.send(
      chunk.map((m) => ({ from: env.emailFrom, to: m.to, subject: m.subject, html: m.html, text: m.text })),
    );
    if (error) {
      console.error("[email] batch failed", error);
      failed.push(...chunk.map((m) => m.to));
    }
  }
  return { failed };
}
