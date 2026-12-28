import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/** HMAC over a list of parts. The first part names the purpose so tokens can't be reused elsewhere. */
export function sign(...parts: (string | number)[]): string {
  return createHmac("sha256", env.secret).update(JSON.stringify(parts.map(String))).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}
