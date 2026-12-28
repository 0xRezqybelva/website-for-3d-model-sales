import { endSession } from "@/lib/auth";
import { adminRoute, redirectTo } from "@/lib/http";

export const POST = adminRoute(async () => {
  await endSession();
  return redirectTo("/");
});
