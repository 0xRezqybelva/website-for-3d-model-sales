import { assertSameOrigin, redirectTo, route } from "@/lib/http";
import { safeNext } from "@/lib/next-path";
import { allow, clientIp, forget } from "@/lib/rate-limit";
import { startUserSession, verifyLogin } from "@/lib/user-auth";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const form = await req.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const next = String(form.get("next") ?? "");
  const fail = (error: string) => redirectTo(`/login?${new URLSearchParams({ error, ...(next && { next }) })}`);
  // Counted before the password check, so parallel guesses can't slip past.
  if (!allow(`login-ip:${clientIp(req)}`, 50) || !allow(`login:${email}`, 10)) return fail("rate");
  const user = await verifyLogin(email, String(form.get("password") ?? ""));
  if (!user) return fail("invalid");
  forget(`login:${email}`);
  await startUserSession(user.id);
  return redirectTo(safeNext(next));
});
