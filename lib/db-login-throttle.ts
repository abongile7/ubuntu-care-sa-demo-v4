import { prisma } from "@/lib/prisma";
import { sessionDigest } from "@/lib/security";

const windowMs = 15 * 60 * 1000;
/** Shared database-backed fixed window. All attempts count, including success. */
export async function allowLogin(email: string, now = Date.now()) {
  const bucket = Math.floor(now / windowMs);
  const key = sessionDigest(email + ":" + bucket);
  const expiresAt = new Date((bucket + 1) * windowMs);
  // Native upsert is atomic on PostgreSQL and SQLite. A concurrent create conflict
  // can occur on other engines; fail closed rather than permit extra attempts.
  const record = await prisma.loginAttemptWindow.upsert({
    where: { key }, create: { key, count: 1, expiresAt },
    update: { count: { increment: 1 } }
  });
  return record.count <= 10;
}
