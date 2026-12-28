import { assertSameOrigin, redirectTo, route } from "@/lib/http";
import { endUserSession } from "@/lib/user-auth";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  await endUserSession();
  return redirectTo("/");
});
