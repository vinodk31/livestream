import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLogs, emailTokens, refreshTokens, users } from "@/server/db/schema";
import { purgeExpiredData } from "@/server/maintenance";
import { setupTestDb } from "../support/db";

let t: Awaited<ReturnType<typeof setupTestDb>>;
beforeAll(async () => {
  t = await setupTestDb();
});
afterAll(async () => {
  await t.close();
});

const DAY = 86_400_000;

describe("purgeExpiredData", () => {
  it("drops dead tokens and strips old audit IPs, leaving everything recent alone", async () => {
    const now = new Date();
    const ago = (days: number) => new Date(now.getTime() - days * DAY);
    const [user] = await t.db
      .insert(users)
      .values({ email: "keep@example.com", name: "Keep", passwordHash: "x" })
      .returning();

    await t.db.insert(refreshTokens).values([
      { userId: user.id, familyId: crypto.randomUUID(), tokenHash: "old", expiresAt: ago(3) },
      { userId: user.id, familyId: crypto.randomUUID(), tokenHash: "live", expiresAt: new Date(now.getTime() + DAY) },
      { userId: user.id, familyId: crypto.randomUUID(), tokenHash: "grace", expiresAt: ago(0.5) },
    ]);
    await t.db.insert(emailTokens).values([
      { userId: user.id, type: "verify_email", tokenHash: "old", expiresAt: ago(2) },
      { userId: user.id, type: "verify_email", tokenHash: "new", expiresAt: new Date(now.getTime() + DAY) },
    ]);
    await t.db.insert(auditLogs).values([
      { action: "auth.login", actorId: user.id, ip: "203.0.113.1", createdAt: ago(120) },
      { action: "auth.login", actorId: user.id, ip: "203.0.113.2", createdAt: ago(10) },
    ]);

    expect(await purgeExpiredData(now)).toEqual({ refreshTokens: 1, emailCodes: 1, auditIpsCleared: 1 });

    expect((await t.db.select().from(refreshTokens)).map((r) => r.tokenHash).sort()).toEqual(["grace", "live"]);
    expect((await t.db.select().from(emailTokens)).map((r) => r.tokenHash)).toEqual(["new"]);
    const logs = await t.db.select().from(auditLogs);
    expect(logs).toHaveLength(2);
    expect(logs.map((l) => l.ip).sort()).toEqual(["203.0.113.2", null]);
  });
});
