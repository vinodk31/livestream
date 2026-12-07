import "server-only";
import { and, isNotNull, lt } from "drizzle-orm";
import { getDb } from "./db";
import { auditLogs, emailTokens, refreshTokens } from "./db/schema";

const DAY = 86_400_000;
/** How long IP addresses are kept on audit-log entries (see the privacy policy). */
export const AUDIT_IP_RETENTION_DAYS = 90;

/**
 * Daily data hygiene, run by the cron route: drops sign-in and email-code tokens that can no
 * longer be used and strips IP addresses from old audit entries. The privacy policy relies on this.
 */
export async function purgeExpiredData(now = new Date()) {
  const db = getDb();
  // Keep a day of slack so a just-expired token still produces a clean "expired" response.
  const cutoff = new Date(now.getTime() - DAY);
  const [refresh, codes, audit] = await Promise.all([
    db.delete(refreshTokens).where(lt(refreshTokens.expiresAt, cutoff)).returning({ id: refreshTokens.id }),
    db.delete(emailTokens).where(lt(emailTokens.expiresAt, cutoff)).returning({ id: emailTokens.id }),
    db
      .update(auditLogs)
      .set({ ip: null })
      .where(and(isNotNull(auditLogs.ip), lt(auditLogs.createdAt, new Date(now.getTime() - AUDIT_IP_RETENTION_DAYS * DAY))))
      .returning({ id: auditLogs.id }),
  ]);
  return { refreshTokens: refresh.length, emailCodes: codes.length, auditIpsCleared: audit.length };
}
