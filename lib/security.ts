import { createHash } from "node:crypto";

/** Store only a one-way digest; possession of a database value cannot authenticate. */
export function sessionDigest(token: string): string {
  return "sha256:" + createHash("sha256").update(token).digest("hex");
}

/** Single-process rehearsal throttle, not a distributed production abuse control. */
export class LoginThrottle {
  private readonly attempts = new Map<string, { count: number; until: number }>();
  constructor(private readonly limit = 10, private readonly windowMs = 15 * 60 * 1000,
    private readonly maxKeys = 10000) {}
  attempt(key: string, now = Date.now()): boolean {
    const current = this.attempts.get(key);
    if (current && current.until > now) {
      if (current.count >= this.limit) return false;
      current.count++;
      return true;
    }
    if (current) this.attempts.delete(key);
    if (this.attempts.size >= this.maxKeys) {
      for (const [id, record] of this.attempts) {
        if (record.until <= now) this.attempts.delete(id);
      }
      if (this.attempts.size >= this.maxKeys) return false;
    }
    this.attempts.set(key, { count: 1, until: now + this.windowMs });
    return true;
  }
  clear(key: string) { this.attempts.delete(key); }
}
