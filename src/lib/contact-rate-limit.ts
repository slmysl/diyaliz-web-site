type RateEntry = { count: number; resetAt: number };

const requests = new Map<string, RateEntry>();
const limit = 5;
const windowMs = 15 * 60 * 1000;
const maxTrackedKeys = 5000;

/** Best-effort per-process guard; production multi-instance deployments should also rate-limit at the hosting edge. */
export function consumeContactRateLimit(key: string, now = Date.now()) {
  for (const [trackedKey, entry] of requests) {
    if (entry.resetAt <= now) requests.delete(trackedKey);
  }

  const current = requests.get(key);
  if (!current || current.resetAt <= now) {
    if (requests.size >= maxTrackedKeys) {
      const oldestKey = requests.keys().next().value;
      if (oldestKey) requests.delete(oldestKey);
    }
    requests.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}
