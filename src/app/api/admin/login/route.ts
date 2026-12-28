import { startSession } from "@/lib/auth";
import { env } from "@/lib/env";
import { assertSameOrigin, redirectTo, route } from "@/lib/http";
import { safeEqual } from "@/lib/sign";

// Per-process lockout: 10 wrong passwords per 15 minutes.
let failures: number[] = [];

export const POST = route(async (req) => {
  assertSameOrigin(req);
  failures = failures.filter((t) => t > Date.now() - 15 * 60_000);
  if (failures.length >= 10) return redirectTo("/admin/login?error=locked");
  const password = String((await req.formData()).get("password") ?? "");
  if (!safeEqual(password, env.adminPassword)) {
    failures.push(Date.now());
    return redirectTo("/admin/login?error=wrong");
  }
  await startSession();
  return redirectTo("/admin");
});
