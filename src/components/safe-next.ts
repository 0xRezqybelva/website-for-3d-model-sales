/** Only same-site relative paths, so a crafted link cannot send a buyer elsewhere. */
export function safeNext(value: unknown, fallback = "/account"): string {
  return typeof value === "string" && /^\/(?![/\\])[^\\\s]*$/.test(value) ? value : fallback;
}
