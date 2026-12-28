import { env } from "./env";

/** Where to go after login. Anything that leaves this site becomes /account. */
export function safeNext(value: unknown): string {
  const raw = typeof value === "string" ? value : "";
  if (!raw.startsWith("/")) return new URL("/account", env.appUrl).href;
  const url = new URL(raw, env.appUrl);
  // Return the full URL: a path such as "//other.site" would change host if resolved again.
  return url.origin === env.appUrl.origin ? url.href : new URL("/account", env.appUrl).href;
}
