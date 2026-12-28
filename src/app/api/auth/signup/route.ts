import { assertSameOrigin, redirectTo, route } from "@/lib/http";
import { safeNext } from "@/lib/next-path";
import { allow, clientIp } from "@/lib/rate-limit";
import { signUp, startUserSession } from "@/lib/user-auth";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const form = await req.formData();
  const next = String(form.get("next") ?? "");
  const fail = (error: string) => redirectTo(`/signup?${new URLSearchParams({ error, ...(next && { next }) })}`);
  if (!allow(`signup:${clientIp(req)}`, 20)) return fail("rate");
  const result = await signUp(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
  if (typeof result === "string") return fail(result);
  await startUserSession(result.id);
  return redirectTo(safeNext(next));
});
