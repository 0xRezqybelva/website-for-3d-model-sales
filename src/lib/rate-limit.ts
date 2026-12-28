// In memory, so per server process. Use a shared store if the site runs on several instances.
const WINDOW = 15 * 60_000;
const hits = new Map<string, number[]>();

/** Records an attempt and returns false once `max` were already made in the last 15 minutes. */
export function allow(key: string, max: number): boolean {
  const now = Date.now();
  if (hits.size > 10_000) {
    for (const [k, times] of hits) if (times.every((t) => t <= now - WINDOW)) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => t > now - WINDOW);
  if (recent.length >= max) return false;
  hits.set(key, [...recent, now]);
  return true;
}

export const forget = (key: string) => hits.delete(key);

// Only trustworthy behind a proxy that sets it (Vercel, Cloudflare); the per-email limit doesn't rely on it.
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
