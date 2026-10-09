import { createHmac, randomBytes } from "node:crypto";

/** Bounded process-local backstop. Configure an edge limit across production replicas. */
export function createDeletionRateLimit() {
  const secret = randomBytes(32);
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (phone: string, now = Date.now()): boolean => {
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
    const key = createHmac("sha256", secret).update(phone).digest("hex");
    const existing = buckets.get(key);
    if ((existing?.count ?? 0) >= 3) return false;
    // Global process limit bounds SMTP traffic; no reliance on spoofable IP headers.
    const global = buckets.get("global");
    if ((global?.count ?? 0) >= 30) return false;
    buckets.set(key, { count: (existing?.count ?? 0) + 1, resetAt: existing?.resetAt ?? now + 15 * 60_000 });
    buckets.set("global", { count: (global?.count ?? 0) + 1, resetAt: global?.resetAt ?? now + 60_000 });
    return true;
  };
}
